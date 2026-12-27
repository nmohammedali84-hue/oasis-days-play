/* Oasis Days — v1.9.4 "Ground, Trees & Birds": the ground and the trees redrawn, in our own
 * Emirati oasis style (rules: ART_STYLE.md — light from the top-left, 3-4 shades per colour,
 * dark brown (never black) outlines on things that stand, soft shadows).
 * Only pictures change: every tile, size, collision, number and animation stays the same.
 *
 * This file is loaded after js/art-oasis.js and replaces its drawings of:
 *   the untouched field (warm dry earth with a fine texture: grains, tiny pebbles, small cracks,
 *   dry grass tufts; it blends softly into the sand), dug soil (neat furrows lit on top; wet soil
 *   a clear step darker and shiny), golden sand with soft wind ripples, lighter packed-sand paths
 *   and the yard, weeds (leafy green clumps) and rocks to clear (round stones, some with moss),
 *   lush grass tufts with tiny flowers by the water, the wet stony bank of the falaj,
 *   date palms (a diamond-patterned trunk, 10 layered fronds, dates in season, a round shadow,
 *   a gentle sway), the ghaf and the sidr (a canopy of 3-4 leaf clusters, branches, fruit),
 *   bushes and reeds. The fruit trees and the birds are sprite sheets: tools/sprites/crops.js,
 *   tools/sprites/crops2.js and tools/sprites/animals.js. */
(function (OD) {
  'use strict';
  var Art = OD.Art, AO = OD.ArtOasis, TS = OD.TILE, hash = Art.hash, sprite = Art.sprite, put = Art.put, shadow = Art.softShadow;
  var P = AO.PAL, mix = AO.mix, vn = AO.noise;
  function f(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function q(ctx, x, y, c) { ctx.fillStyle = c; ctx.fillRect(x, y, 0.5, 0.5); }
  function ell(ctx, x, y, rx, ry, c, rot) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2); ctx.fill(); }
  function h2(v) { return Math.round(v * 2) / 2; }
  function now() { return OD.Game ? OD.Game.time : 0; }
  function season() { return Art.seasonNow ? Art.seasonNow() : 'winter'; }
  function wind() { return OD.Weather && OD.Weather.wind ? OD.Weather.wind() : 0; }

  var AG = OD.ArtGround = { version: '1.9.4' };
  AO.version = '1.9.4';
  /* the new colours (see ART_STYLE.md) */
  P.earth = ['#946638', '#ab7c4c', '#bf925e', '#d4ab76'];                  // untouched field: warm dry earth
  P.path = ['#d2ae76', '#eed8a8', '#f5e3ba', '#fcf0d2'];                   // paths and the yard: lighter packed golden sand
  P.soilDry = ['#4d2f1a', '#653f24', '#7c4f31', '#946240', '#b07c55'];      // dug soil: clearly darker than the field
  P.soilWet = ['#22130b', '#331f13', '#45291b', '#5a3724', '#77503a'];      // wet soil: a clear step darker again
  P.weed = ['#2a4a1c', '#3c6a26', '#57932f', '#7fba45', '#b2da6e'];
  P.bank = ['#6f675e', '#8e857a', '#ada392', '#d4cab6'];                   // the stones of the falaj bank
  var STRAW = ['#9a7a3e', '#bf9c52', '#dcc078'];

  /* ======================= the untouched field ======================= */
  /* warm dry earth: one calm base with a very gentle tone, fine grains (no big blotches) */
  function fieldPixel(ctx, wx, wy) {
    var E = P.earth, n = vn(wx, wy, 23, 801) * 0.65 + vn(wx, wy, 7, 802) * 0.35;
    f(ctx, wx, wy, 1, 1, n < 0.34 ? mix(E[1], E[0], 0.3) : (n > 0.67 ? mix(E[1], E[2], 0.45) : E[1]));
    var h = hash(wx, wy, 803);
    if (h < 0.11) q(ctx, wx + (h < 0.055 ? 0 : 0.5), wy + 0.5, mix(E[0], E[1], 0.35));       // a fine dark grain
    else if (h > 0.94) q(ctx, wx + 0.5, wy, E[3]);                                           // a light grain
  }
  AG.fieldPixel = fieldPixel;
  AO.earthCell = function (ctx, wx, wy) { fieldPixel(ctx, wx, wy); };                       // the earth that reaches into the sand
  function tinyPebble(ctx, x, y) {
    var S = P.stone;
    f(ctx, x, y, 1.5, 1, S[1]); q(ctx, x, y, S[3]); q(ctx, x + 1, y + 0.5, S[0]); f(ctx, x, y + 1, 1.5, 0.5, 'rgba(60,35,15,0.3)');
  }
  function crack(ctx, x, y, seed) {
    var E = P.earth, dx = 0, dy = 0;
    for (var i = 0; i < 6; i++) {
      q(ctx, x + dx, y + dy, mix(E[0], '#5a3a20', 0.4));
      if (i % 2 === 0) q(ctx, x + dx - 0.5, y + dy - 0.5, mix(E[2], E[3], 0.5));
      dx += 0.5; dy += hash(seed, i, 806) < 0.5 ? 0.5 : (hash(seed, i, 807) < 0.4 ? -0.5 : 0);
      if (i === 3 && hash(seed, 0, 808) < 0.5) q(ctx, x + dx, y + dy + 0.5, mix(E[0], '#5a3a20', 0.4));     // a little fork
    }
  }
  function dryTuft(ctx, x, y) {
    f(ctx, x - 1, y + 0.5, 3.5, 0.5, 'rgba(70,45,20,0.25)');
    [[-1, 1.5, 0], [-0.5, 2.5, 1], [0, 3, 2], [0.5, 2, 1], [1, 2.5, 2], [1.5, 1.5, 0]].forEach(function (b) {
      for (var k = 0; k < b[1]; k += 0.5) q(ctx, x + b[0] + (b[0] < 0 ? -k * 0.3 : (b[0] > 0.5 ? k * 0.3 : 0)), y - k, k > b[1] - 1 ? STRAW[2] : STRAW[b[2] > 1 ? 1 : 0]);
    });
  }
  Art.field = function (ctx, tx, ty) {
    var area = OD.Map, X = tx * TS, Y = ty * TS, edge = false, i, j;
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var k = AO.kindAt(area, tx + dx, ty + dy); if (k !== 'f' && k !== 'w') edge = true; }
    // at the field's edge the sand shows through in a soft, organic line (the same line the sand tile draws)
    if (edge) AO.sandTexture(ctx, tx, ty, AO.sandRamp(AO.areaMood()));
    function inside(wx, wy) { return !edge || AO.share(area, wx + 0.5, wy + 0.5, 'f') + (vn(wx, wy, 4, 771) - 0.5) * 0.45 > 0.42; }
    for (j = 0; j < 16; j++) for (i = 0; i < 16; i++) if (inside(X + i, Y + j)) fieldPixel(ctx, X + i, Y + j);
    // tiny pebbles, a small crack, now and then a dry grass tuft (calm: they never fight with the farmer)
    var np = Math.floor(hash(tx, ty, 811) * 3.4);
    for (i = 0; i < np; i++) { var px = X + 1 + Math.floor(hash(tx, ty, 812 + i) * 26) / 2, py = Y + 1 + Math.floor(hash(tx, ty, 816 + i) * 26) / 2; if (inside(px, py)) tinyPebble(ctx, px, py); }
    if (hash(tx, ty, 820) < 0.42) { var cx = X + 3 + Math.floor(hash(tx, ty, 821) * 16) / 2, cy = Y + 3 + Math.floor(hash(tx, ty, 822) * 18) / 2; if (inside(cx, cy)) crack(ctx, cx, cy, tx * 31 + ty); }
    if (hash(tx, ty, 825) < 0.28) { var tx2 = X + 3 + Math.floor(hash(tx, ty, 826) * 20) / 2, ty2 = Y + 5 + Math.floor(hash(tx, ty, 827) * 18) / 2; if (inside(tx2, ty2)) dryTuft(ctx, tx2, ty2); }
    if (season() === 'winter') for (i = 0; i < 2; i++) { var gx = X + 2 + Math.floor(hash(tx, ty, 840 + i) * 24) / 2, gy = Y + 2 + Math.floor(hash(tx, ty, 844 + i) * 24) / 2; if (inside(gx, gy) && hash(tx, ty, 848 + i) < 0.5) { q(ctx, gx, gy, '#6f9e44'); q(ctx, gx + 0.5, gy - 0.5, '#8cb85a'); } }
  };

  /* ======================= dug soil: neat furrows; wet = darker and shiny ======================= */
  /* v4.2 "Good Soil": lv 0 tired (pale, sandy, cracked) .. 1 normal .. 2 good .. 3 rich (dark, with crumbs of straw and leaf) */
  P.soilLv = {
    d: [['#8a6240', '#a07a50', '#b98d5e', '#cba274', '#dfbd90'], P.soilDry, ['#3b2214', '#4f2e1a', '#623a22', '#784a2c', '#976442'], ['#2c150c', '#3a1d12', '#472518', '#5c3320', '#7d4c30']],
    w: [['#4a3422', '#5a412b', '#6c5036', '#806245', '#9c7c5a'], P.soilWet, ['#1c0f09', '#2a180f', '#3a2115', '#4c2d1d', '#684530'], ['#150a06', '#20110b', '#2d180f', '#3d2316', '#573726']]
  };
  Art.soil = function (ctx, tx, ty, wet, lv) {
    if (lv === undefined) lv = 1;
    var v = Math.floor(hash(tx, ty, 101) * 3), key = 'gSoil' + (wet ? 'w' : 'd') + v + (lv === 1 ? '' : 'L' + lv);
    var c = sprite(key, 16, 16, function (g) {
      var C = P.soilLv[wet ? 'w' : 'd'][lv], i, x;
      f(g, 0, 0, 16, 16, C[1]);
      for (i = 0; i < 4; i++) {
        var y = i * 4;
        // the ridge: a soft, crumbly mound (an uneven top, rounded ends), lit from the top-left
        for (x = 1; x < 15; x += 0.5) {
          var hh = hash(x * 2 + v * 37, i, 110), end = x < 1.6 || x > 14.4;
          var wave = h2(Math.sin((x + v * 3) / 2.4 + i * 1.7) * 0.35 + 0.25), clump = hash(Math.floor((x + v) / 3), i + v * 3, 112) < 0.25 ? 0.5 : 0;
          var top = y + 0.5 + wave + clump + (hh < 0.18 || end ? 0.5 : 0), bot = y + 3.2 + wave * 0.5 - (end ? 0.5 : 0), shade = x > 12 ? 0.35 : 0;
          f(g, x, top, 0.5, bot - top, mix(C[2], C[1], shade));
          f(g, x, bot - 0.5, 0.5, 0.5, mix(C[2], C[1], 0.55));                 // the ridge rounds off into the groove
          f(g, x, top, 0.5, 1, mix(C[3], C[2], shade + (hh > 0.75 ? 0.4 : 0)));
          if (!end && hh > 0.3 && hh < 0.82 && x < 12.5) q(g, x, top, C[4]);    // the light edge on top of the furrow (broken, like crumbly earth)
          if (hh > 0.93) q(g, x, top + 1.5, C[4]); else if (hh < 0.06) q(g, x, top + 1.5, C[1]);   // crumbs and little holes
        }
        // the furrow: a dark groove under the ridge
        f(g, 0.5, y + 3, 15, 1, C[1]);
        for (x = 1; x < 15; x += 0.5) if (hash(x * 2, i + v * 9, 111) < 0.7) q(g, x, y + 3.5, C[0]);
        if (wet) {
          // water standing in the groove reflects the sky; soft glints along the wet ridge
          var rx = 1.5 + Math.floor(hash(v, i, 120) * 10) / 2, rl = 2.5 + Math.floor(hash(i, v, 122) * 6) / 2;
          f(g, rx, y + 3, rl, 0.5, 'rgba(110,160,190,0.5)'); f(g, rx + rl + 2, y + 3, 1.5, 0.5, 'rgba(110,160,190,0.35)');
          var gx = 2 + Math.floor(hash(v, i, 121) * 14) / 2;
          f(g, gx, y + 1, 1.5, 0.5, 'rgba(225,240,248,0.55)'); q(g, gx + 0.5, y + 1, 'rgba(255,255,255,0.75)');
        }
      }
      if (lv === 0) for (i = 0; i < 3; i++) { var ax = 2 + Math.floor(hash(v, i, 130) * 20) / 2, ay = 1.5 + i * 5; f(g, ax, ay, 2.5, 0.5, C[0]); f(g, ax + 2, ay + 0.5, 0.5, 1.5, C[0]); }      // dry cracks
      if (lv > 1) for (i = 0; i < (lv === 3 ? 7 : 3); i++) { var bx = 1 + Math.floor(hash(v, i, 131) * 27) / 2, by = 1 + Math.floor(hash(i, v, 132) * 27) / 2; f(g, bx, by, 1, 0.5, i % 3 ? '#a8794a' : '#7f9a45'); }      // straw and leaf crumbs
      // the dug edge: a soft lip of lighter earth on top, shade on the bottom and right
      f(g, 0, 0, 16, 0.5, wet ? 'rgba(255,235,200,0.10)' : 'rgba(255,230,190,0.2)'); f(g, 0, 15.5, 16, 0.5, 'rgba(25,12,6,0.26)');
      f(g, 15.5, 0, 0.5, 16, 'rgba(25,12,6,0.14)'); f(g, 0, 0, 0.5, 16, 'rgba(25,12,6,0.08)');
    });
    put(ctx, c, tx * TS, ty * TS);
  };
  AG.soilKey = function (wet, v) { return 'gSoil' + (wet ? 'w' : 'd') + (v || 0); };

  /* ======================= sand: light golden, soft wind ripples ======================= */
  AO.sandTexture = function (ctx, tx, ty, R) {
    var X = tx * TS, Y = ty * TS, i, j;
    f(ctx, X, Y, TS, TS, R[1]);
    for (j = 0; j < 16; j++) for (i = 0; i < 16; i++) {                   // a gentle tone that flows across the tiles
      var wx = X + i, wy = Y + j, n = vn(wx, wy, 21, 701) * 0.7 + vn(wx, wy, 6, 702) * 0.3;
      if (n < 0.33) f(ctx, wx, wy, 1, 1, mix(R[1], R[0], 0.3)); else if (n > 0.68) f(ctx, wx, wy, 1, 1, mix(R[1], R[2], 0.6));
    }
    // soft wind ripples: long gentle waves, a light crest over a soft shade, in drifting patches
    for (var row = Math.floor(Y / 5) - 1; row <= Math.floor((Y + 16) / 5); row++) {
      var y0 = row * 5 + 2;
      for (var x = 0; x < 16; x++) {
        var wx2 = X + x, patch = vn(wx2, y0, 30, 703);
        if (patch < 0.6) continue;
        var y = h2(y0 + Math.sin(wx2 / 5.5 + row * 1.9) * 1.3 + (vn(wx2, row, 12, 705) - 0.5) * 2);
        if (y < Y || y > Y + 15.5) continue;
        if (patch < 0.66 && hash(wx2, row, 704) < 0.5) continue;           // ripples fade out softly at a patch edge
        f(ctx, wx2, y - 0.5, 1, 0.5, mix(R[2], R[3], 0.35)); f(ctx, wx2, y, 1, 0.5, mix(R[1], R[0], 0.35));
      }
    }
    for (i = 0; i < 3; i++) q(ctx, X + Math.floor(hash(tx, ty, 710 + i) * 32) / 2, Y + Math.floor(hash(tx, ty, 720 + i) * 32) / 2, i % 2 ? mix(R[0], R[1], 0.4) : R[3]);
    var hp = hash(tx, ty, 730);
    if (hp > 0.86) AO.pebble(ctx, X + 2 + Math.floor(hash(tx, ty, 731) * 11), Y + 3 + Math.floor(hash(tx, ty, 732) * 10), hp > 0.93 ? 3 : 2);
  };
  /* paths and the yard: lighter packed sand, smooth, with a few flat stones */
  AO.pathCell = function (ctx, wx, wy) {
    var C = P.path, n = vn(wx, wy, 14, 761) * 0.7 + vn(wx, wy, 4, 762) * 0.3;
    f(ctx, wx, wy, 1, 1, n < 0.32 ? mix(C[1], C[0], 0.35) : (n > 0.7 ? C[2] : C[1]));
    var h = hash(wx, wy, 763);
    if (h < 0.05) q(ctx, wx, wy + 0.5, mix(C[0], C[1], 0.3)); else if (h > 0.96) q(ctx, wx + 0.5, wy, C[3]);
  };
  AO.pavingStones = function (ctx, tx, ty) {
    var S = P.stone;
    if (hash(tx, ty, 765) > 0.35) return;
    var x = tx * TS + 3 + Math.floor(hash(tx, ty, 767) * 8), y = ty * TS + 3 + Math.floor(hash(tx, ty, 769) * 9), w = 3 + Math.floor(hash(tx, ty, 771) * 2);
    f(ctx, x + 0.5, y + 2, w, 0.5, 'rgba(80,55,25,0.25)');
    f(ctx, x, y, w, 2, mix(S[2], P.path[1], 0.35)); f(ctx, x + 0.5, y, w - 1, 0.5, S[3]); f(ctx, x + w - 0.5, y + 0.5, 0.5, 1.5, S[1]);
  };

  /* ======================= things to clear: weeds and rocks ======================= */
  function weedClump(g, v) {
    var W = P.weed;
    ell(g, 8.5, 12.5, 5.5, 1.6, 'rgba(50,40,15,0.3)');
    var leaves = [], n = 7 + v;
    for (var k = 0; k < n; k++) {
      var a = -Math.PI / 2 + (k - (n - 1) / 2) * (2.6 / (n - 1)) + (hash(k, v, 341) - 0.5) * 0.25, len = 3.2 + hash(k, v, 342) * 1.3;
      leaves.push({ a: a, len: len, back: k % 2 === 0 });
    }
    // back leaves (darker) first, then front leaves lit on their top-left side
    [true, false].forEach(function (back) {
      leaves.forEach(function (L) {
        if (L.back !== back) return;
        var cx = 8 + Math.cos(L.a) * L.len * 0.62, cy = 11.5 + Math.sin(L.a) * L.len * 0.62 * (back ? 0.9 : 0.75);
        ell(g, cx, cy, L.len * 0.62 + 0.5, 1.55, P.outline, L.a);
        ell(g, cx, cy, L.len * 0.62, 1.1, back ? W[1] : W[2], L.a);
        ell(g, cx - 0.4, cy - 0.4, L.len * 0.4, 0.5, back ? W[2] : W[3], L.a);
        if (!back) q(g, h2(cx + Math.cos(L.a) * L.len * 0.45 - 0.5), h2(cy + Math.sin(L.a) * L.len * 0.35 - 0.5), W[4]);
      });
    });
    ell(g, 8, 11.8, 1.6, 1, W[0]); q(g, 7.5, 11, W[3]);
    if (v === 2) { [[5, 8], [10.5, 7.5]].forEach(function (p) { q(g, p[0], p[1], '#f4d24a'); q(g, p[0] + 0.5, p[1], '#f4d24a'); q(g, p[0], p[1] + 0.5, '#e8b030'); q(g, p[0] + 0.5, p[1] + 0.5, '#fff1a0'); }); }   // tiny yellow flowers
  }
  function roundStone(g, x, y, rx, ry, moss) {
    var S = P.stone, G = P.weed;
    ell(g, x + 1.2, y + ry + 0.6, rx + 0.8, 1.6, 'rgba(60,35,15,0.32)');                          // a small soft shadow
    ell(g, x, y, rx + 0.6, ry + 0.6, P.outline);
    ell(g, x, y, rx, ry, S[0]);                                                                     // dark underside
    ell(g, x - rx * 0.12, y - ry * 0.16, rx * 0.88, ry * 0.78, S[1]);
    ell(g, x - rx * 0.3, y - ry * 0.38, rx * 0.55, ry * 0.45, S[2]);                                // light from the top-left
    ell(g, x - rx * 0.45, y - ry * 0.55, rx * 0.22, ry * 0.18, S[3]);                               // the highlight
    q(g, h2(x + rx * 0.3), h2(y + ry * 0.1), S[0]); q(g, h2(x + rx * 0.3 + 0.5), h2(y + ry * 0.1 + 0.5), S[0]);   // a small crack
    if (moss) { ell(g, x - rx * 0.1, y - ry * 0.75, rx * 0.5, ry * 0.28, G[2]); q(g, h2(x - rx * 0.3), h2(y - ry * 0.9), G[4]); q(g, h2(x + rx * 0.2), h2(y - ry * 0.7), G[1]); }
  }
  /* v2.2: four looks each for weeds and rocks, set a little off the tile centre, some mirrored and some
     smaller, so the first field reads as wild ground with bare earth between, not a repeated tile */
  function dryWeed(g) {                                                     // a thin, straw-tipped grass tuft
    var W = P.weed;
    ell(g, 8, 12.6, 4, 1.2, 'rgba(50,40,15,0.28)');
    [[-3, 4, -0.5], [-2, 5.5, -0.3], [-0.5, 6.5, -0.1], [0.5, 7, 0.05], [1.5, 6, 0.25], [3, 4.5, 0.45]].forEach(function (b, i) {
      for (var k = 0; k < b[1]; k += 0.5) q(g, h2(8 + b[0] * 0.5 + b[2] * k), h2(12.5 - k), k > b[1] - 1.5 ? STRAW[1 + (i % 2)] : (k < 1 ? W[1] : W[2 + (i % 2)]));
    });
  }
  Art.debris = function (ctx, tx, ty, kind) {
    var v = Math.floor(hash(tx, ty, 330) * 4);
    var c = sprite('gDeb' + kind + v, 16, 16, function (g) {
      if (kind === 'rock') {
        if (v === 3) { roundStone(g, 6.4, 10, 3.2, 2.4, false); roundStone(g, 10.6, 11.4, 2.4, 1.8, true); roundStone(g, 9.2, 7.6, 1.5, 1.1, false); }   // a little cluster
        else { roundStone(g, 8, 9.2, 4.6 + v * 0.4, 3.3 + v * 0.2, v === 1); if (v === 2) roundStone(g, 3.2, 11.6, 1.6, 1.1, false); }
      } else if (kind === 'weed') { if (v === 3) dryWeed(g); else weedClump(g, v); }
      else {                                                                                         // drifted sand
        ell(g, 8, 10, 6.5, 3.5, '#e4c58c'); ell(g, 7, 9.2, 4.5, 2.2, '#efd6a2');
        f(g, 3, 8, 8, 0.5, '#f8e8c4'); f(g, 5, 11.5, 8, 0.5, '#c8a46c'); q(g, 6, 9, '#fbf0dc');
      }
    });
    if (kind === 'sand') { put(ctx, c, tx * TS, ty * TS); return; }
    var ox = Math.round((hash(tx, ty, 331) - 0.5) * 6) / 2, oy = Math.round((hash(tx, ty, 332) - 0.5) * 4) / 2;   // up to 1.5 px off centre
    var sc = hash(tx, ty, 333) < 0.3 ? 0.78 : 1, flip = hash(tx, ty, 334) < 0.5;                                 // some smaller, half mirrored
    ctx.save(); ctx.translate(tx * TS + 8 + ox, ty * TS + 12 + oy); ctx.scale(flip ? -sc : sc, sc);
    ctx.drawImage(c, -8, -12, 16, 16); ctx.restore();
  };
  AG.debrisKey = function (kind, v) { return 'gDeb' + kind + (v || 0); };

  /* ======================= grass: lush tufts with tiny flowers by the water ======================= */
  function grassAtWater(tx, ty) {
    var M = OD.Map; if (!M) return false;
    for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) if (AO.wetAt(tx + dx, ty + dy) && M.inside(tx + dx, ty + dy)) return true;
    return false;
  }
  var grass0 = Art.grass;
  Art.grass = function (ctx, tx, ty) {
    grass0.apply(this, arguments);
    var palm = OD.Map.get(tx, ty) === OD.MapT.PALM, X = tx * TS, Y = ty * TS;
    if (!palm && grassAtWater(tx, ty)) {                                     // lusher by the water
      for (var i = 0; i < 3; i++) Art.tuft(ctx, X + 2 + hash(tx, ty, 870 + i) * 12, Y + 4 + hash(tx, ty, 874 + i) * 10, 1.25);
      if (season() !== 'summer' && hash(tx, ty, 878) < 0.6) for (var k = 0; k < 3; k++) AO.flower(ctx, X + 2 + hash(tx, ty, 880 + k) * 11, Y + 3 + hash(tx, ty, 884 + k) * 10, ['#f7f3ea', '#f2e15c', '#f4b8cc'][(tx + ty + k) % 3]);
    }
    bankEdge(ctx, tx, ty);
  };
  var sand0 = Art.sand;
  Art.sand = function (ctx, tx, ty) { sand0.apply(this, arguments); bankEdge(ctx, tx, ty); };
  /* lush tufts: more blades, three greens, a few tiny flowers; they sway (drawn every frame) */
  function grassRampNow() { return P.grass[season()] || P.grass.spring; }
  function tuftDraw(ctx, x, y, s, lean, C, lush, fl) {
    f(ctx, x - 1.5, y + 0.5, 4.5, 0.5, 'rgba(45,55,20,0.25)');
    var blades = lush ? [[-1.5, 2, 0], [-1, 2.5, 1], [-0.5, 3.5, 2], [0, 4, 2], [0.5, 3, 1], [1, 3.5, 2], [1.5, 2.5, 1], [2, 2, 0]] : [[-1, 1.5, 0], [-0.5, 2.5, 1], [0, 3, 2], [0.5, 2, 1], [1, 2.5, 2], [1.5, 1.5, 0]];
    for (var b = 0; b < blades.length; b++) {
      var B = blades[b], hgt = B[1] * s, spread = B[0] * 0.35;
      for (var k = 0; k < hgt; k += 0.5) {
        var r = k / hgt, xx = h2(x + B[0] + spread * r * 2 + lean * 0.5 * r * r * 2);
        q(ctx, xx, h2(y - k), r > 0.75 ? C[Math.min(3, B[2] + 1)] : (r < 0.3 ? C[0] : C[B[2]]));
      }
    }
    if (fl) { var fx = h2(x + 0.5 + lean * 0.5), fy = h2(y - 3.5 * s); q(ctx, fx - 0.5, fy, fl); q(ctx, fx + 0.5, fy, fl); q(ctx, fx, fy - 0.5, fl); q(ctx, fx, fy + 0.5, fl); q(ctx, fx, fy, '#fff1a0'); }
  }
  Art.drawTufts = function (ctx, area, t) {
    var list = area.tufts; if (!list || !list.length) return;
    var C = grassRampNow(), wl = wind(), speed = 1.4 + wl * 1.8, amp = wl === 2 ? 2 : (wl === 1 ? 1.4 : 1), T = OD.MapT, sid = season();
    for (var i = 0; i < list.length; i++) {
      var p = list[i], lean = Math.round(Math.sin(t * speed + p[0] * 0.21 + p[1] * 0.13) * amp + (wl === 2 ? 0.6 : 0));
      var tx = Math.floor(p[0] / TS), ty = Math.floor(p[1] / TS), lush = area.get(tx, ty) === T.GRASS || p[2] > 1.15;
      var fl = lush && sid !== 'summer' && hash(Math.round(p[0] * 2), Math.round(p[1] * 2), 890) < 0.3 ? ['#f7f3ea', '#f2e15c', '#f4b8cc', '#c08be0'][Math.floor(hash(tx, ty, 891) * 4)] : null;
      tuftDraw(ctx, p[0], p[1], p[2], lean, C, lush, fl);
    }
  };

  /* ======================= the falaj bank: a wet, darker edge and stones ======================= */
  function bankEdge(ctx, tx, ty) {
    var M = OD.Map, T = OD.MapT;
    function water(x, y) { if (!M.inside(x, y)) return false; var t = M.get(x, y); return t === T.WATER; }                    // v3.5 not the round spring: it has its own ring of stones
    var X = tx * TS, Y = ty * TS, S = P.bank;
    [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(function (d, side) {
      if (!water(tx + d[0], ty + d[1])) return;
      for (var k = 0; k < 3; k++) {                                          // wet sand: darker towards the water
        ctx.fillStyle = 'rgba(80,52,28,' + [0.34, 0.2, 0.09][k] + ')';
        if (d[1] === -1) ctx.fillRect(X, Y + k, TS, 1); else if (d[1] === 1) ctx.fillRect(X, Y + 15 - k, TS, 1);
        else if (d[0] === -1) ctx.fillRect(X + k, Y, 1, TS); else ctx.fillRect(X + 15 - k, Y, 1, TS);
      }
      for (var n = 0; n < 2; n++) {                                          // round stones along the edge, some half in the wet sand
        if (hash(tx * 4 + side, ty, 940 + n) < 0.55) continue;
        var along = 2.5 + n * 7 + Math.floor(hash(tx, ty * 4 + side, 944 + n) * 6) / 2, rx = 1.6 + hash(tx, ty, 948 + n + side) * 0.9, ry = rx * 0.7;
        var sx = d[0] === 0 ? X + along : (d[0] === -1 ? X + 1.8 : X + 14.2), sy = d[0] !== 0 ? Y + along : (d[1] === -1 ? Y + 1.8 : Y + 14);
        ell(ctx, sx + 0.6, sy + ry * 0.7, rx + 0.3, ry * 0.55, 'rgba(40,25,12,0.3)');
        ell(ctx, sx, sy, rx, ry, S[0]); ell(ctx, sx - 0.25, sy - 0.25, rx * 0.8, ry * 0.75, S[1]);
        ell(ctx, sx - rx * 0.35, sy - ry * 0.4, rx * 0.4, ry * 0.35, S[2]); q(ctx, h2(sx - rx * 0.5), h2(sy - ry * 0.6), S[3]);
      }
    });
  }
  AG.bankEdge = bankEdge;

  /* ======================= the oasis pool: a ring of round, shaded stones ======================= */
  Art.spring = function (ctx, sp, t, low) {
    var x = sp.x * TS, y = sp.y * TS, w = sp.w * TS, h = sp.h * TS, S = P.stone, W = P.water, n = 18, cx0 = x + w / 2, cy0 = y + h / 2;
    ell(ctx, cx0, cy0 + 0.5, w / 2 - 0.5, h / 2 - 0.5, 'rgba(90,60,30,0.26)');                      // wet sand around the pool
    f(ctx, x + w - 7, y + TS + 3, 7, TS - 6, W[2]); f(ctx, x + w - 7, y + TS + 3, 7, 1, W[4]);         // the channel leaves on the right
    // the water: round, deepest in the middle, a dark wet face under the far rim, a light near edge
    ell(ctx, cx0, cy0 + 0.5, w / 2 - 3.5, h / 2 - 3.5, W[3]);
    ell(ctx, cx0, cy0 + 0.8, w / 2 - 4.5, h / 2 - 4.8, W[2]);
    ell(ctx, cx0, cy0 + 1.4, w / 2 - 8, h / 2 - 8.5, W[1]);
    ell(ctx, cx0, cy0 + 1.8, w / 2 - 12.5, h / 2 - 13, W[0]);
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx0, cy0 + 0.5, w / 2 - 3.5, h / 2 - 3.5, 0, 0, Math.PI * 2); ctx.clip();
    f(ctx, x, y + 3, w, 3, mix(W[0], S[0], 0.45)); f(ctx, x, y + 6, w, 0.5, W[4]);
    if (low) f(ctx, x, y + 3, w, 8, 'rgba(201,166,108,0.5)');
    ctx.restore();
    // rings from the spring head, sparkles, lilies
    for (var r0 = 0; r0 < 3; r0++) {
      var rr = (t * 5 + r0 * 5) % 15, al = Math.max(0, 0.7 - rr / 15);
      ctx.strokeStyle = 'rgba(226,246,236,' + al.toFixed(2) + ')'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.ellipse(cx0, cy0 + 1, rr, rr * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
    }
    f(ctx, cx0 - 1, cy0 + 0.5, 2, 1, W[5]);
    if (Math.sin(t * 2.1) > 0.8) f(ctx, x + 12, y + 11, 1, 1, W[5]);
    if (Math.sin(t * 1.7 + 2) > 0.85) f(ctx, x + w - 15, y + h - 13, 1, 1, W[5]);
    [[x + 9, y + h - 13, true], [x + w - 16, y + 10, false], [x + w - 13, y + h - 14, false]].forEach(function (L) {
      var bob = Math.sin(t * 1.2 + L[0]) > 0.6 ? 0.5 : 0, lx = L[0], ly = L[1] + bob;
      f(ctx, lx - 0.5, ly + 2, 4.5, 0.5, 'rgba(10,40,50,0.35)'); f(ctx, lx, ly, 4, 2, P.palm[2]); f(ctx, lx + 0.5, ly - 0.5, 3, 0.5, P.palm[3]); f(ctx, lx, ly + 1.5, 4, 0.5, P.palm[1]); f(ctx, lx + 2, ly, 0.5, 1, P.palm[1]);
      if (L[2]) { f(ctx, lx + 0.5, ly - 1, 1.5, 1, '#f4b8cc'); q(ctx, lx + 1, ly - 1.5, '#ffe2ec'); q(ctx, lx + 1, ly - 0.5, '#f6d860'); }
    });
    // the rim: stones of different sizes, outlined, lit from the top-left, wet and darker on the water side
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2 - Math.PI / 2, rx0 = w / 2 - 2.8, ry0 = h / 2 - 2.8;
      var cx = x + w / 2 + Math.cos(a) * rx0, cy = y + h / 2 + Math.sin(a) * ry0, sz = 2.6 + hash(i, sp.x, 960) * 1.2;
      if (Math.cos(a) > 0.86 && Math.abs(Math.sin(a)) < 0.45) continue;          // the channel leaves on the right
      ell(ctx, cx + 0.6, cy + 1, sz + 0.4, sz * 0.6, 'rgba(40,25,12,0.3)');
      ell(ctx, cx, cy, sz + 0.5, sz * 0.75 + 0.5, P.outline);
      ell(ctx, cx, cy, sz, sz * 0.75, S[0]);
      ell(ctx, cx - 0.4, cy - 0.4, sz * 0.82, sz * 0.6, S[1]);
      ell(ctx, cx - sz * 0.35, cy - sz * 0.3, sz * 0.45, sz * 0.3, S[2]);
      q(ctx, h2(cx - sz * 0.5), h2(cy - sz * 0.45), S[3]);
      if (hash(i, sp.y, 961) < 0.3) ell(ctx, cx - 0.5, cy - sz * 0.55, sz * 0.45, 0.6, P.weed[2]);   // a little moss
    }
  };

  /* ======================= date palms ======================= */
  /* a frond: a curved midrib with leaflets on both sides; the upper side catches the light */
  function frond(g, cx, cy, a, len, droop, C) {
    var nx = -Math.sin(a), ny = Math.cos(a) * 0.55, up = ny < 0 ? 1 : -1;
    for (var i = 1; i <= 28; i++) {
      var k = i / 28, x = cx + Math.cos(a) * len * k, y = cy + Math.sin(a) * len * k * 0.55 + droop * k * k * len * 0.55;
      var lw = (k < 0.12 ? 0.6 : 3.6 * (1 - k * 0.55)) ;
      if (i % 2 === 0 && k < 0.97) for (var j = 1; j <= 6; j++) {
        var d = lw * j / 6, dl = j * 0.32 + k * 0.4;
        var c1 = j >= 5 ? C[1] : C[2], c2 = j >= 5 ? C[0] : C[1];
        if (j === 2 && i % 4 === 0) c1 = C[3];
        q(g, h2(x + nx * d * up + Math.cos(a) * d * 0.25), h2(y + ny * d * up + dl), c1);     // the lit side
        q(g, h2(x - nx * d * up + Math.cos(a) * d * 0.25), h2(y - ny * d * up + dl), c2);     // the shaded side
      }
      q(g, h2(x), h2(y), C[0]); if (k < 0.8) q(g, h2(x), h2(y - 0.5), C[3]);                // the midrib, lit on top
    }
  }
  Art.palm = function (ctx, cx, by, trunkH, s, fruit) {
    s = s || 1; trunkH = trunkH || 22;
    var wl = wind(), t = now(), frame = ((Math.floor(t * (2.2 + wl * 2.4) + cx * 0.37 + by * 0.11) % 8) + 8) % 8;
    var sway = Math.sin(frame / 8 * Math.PI * 2) * (0.035 + wl * 0.05) + (wl === 2 ? 0.05 : 0);
    var W = 56 * s + 4, H = trunkH + 22 * s + 6, key = 'gPalm' + trunkH + '_' + s + '_' + (fruit || 0) + '_' + frame + '_w' + wl + season();
    var c = sprite(key, W, H, function (g) {
      var bx = W / 2, top = H - trunkH - 1, lean = 1.5 * s, Tr = P.trunk, y;
      // the trunk: outlined, rounder at the foot, a diamond pattern of old frond bases
      for (y = 0; y < trunkH; y++) {
        var k = y / trunkH, w = h2(3.5 * s + (1 - k) * 1.2), x = h2(bx + lean * k * k - w / 2), yy = H - 2 - y;
        f(g, x - 0.5, yy, w + 1, 1, P.outline);
        f(g, x, yy, w, 1, Tr[2]); f(g, x, yy, 0.5, 1, Tr[3]); f(g, x + w - 1, yy, 1, 1, Tr[1]);
        var off = Math.floor(y / 5) % 2 ? 0.75 : 0;                          // every row of bases sits between the ones below
        if (y % 5 < 1) for (var dx = off; dx < w - 0.5; dx += 1.5) { q(g, x + dx, yy, Tr[0]); q(g, x + dx + 0.5, yy, Tr[1]); }   // the lower edges of the old bases
        else if (y % 5 < 3) for (var dx2 = off + 0.75; dx2 < w - 0.5; dx2 += 1.5) q(g, x + dx2, yy, dx2 < w / 2 ? Tr[3] : Tr[1]);   // their lit middles
      }
      ell(g, bx - 0.2, H - 1.5, 2.6 * s + 0.8, 1, Tr[1]); f(g, bx - 2.6 * s, H - 2, 5.2 * s, 0.5, Tr[0]);   // the root flare
      var ccx = h2(bx + lean), grey = season() === 'summer' ? 0.12 : 0;
      var C0 = [mix(P.palm[0], '#8a8040', grey), mix(P.palm[1], '#8a8040', grey), mix(P.palm[2], '#a09048', grey), mix(P.palm[3], '#c0b060', grey)];
      var C1 = [C0[1], C0[2], C0[3], mix(P.palm[4], '#d0c070', grey)];
      var dry = fruit === 'dry';                                            // v2.4 an old, half-dead palm of the grove: brown, drooping fronds
      if (dry) { C0 = ['#4a3418', '#6a4c24', '#866434', '#a07c44']; C1 = ['#5a4020', '#7a5a2c', '#98763e', '#b8945a']; }
      // a skirt of old, dry fronds hanging under the crown
      [[-2.2, 3], [1.8, 3.5], [-0.4, 4]].forEach(function (d, n) { for (var j = 0; j < d[1] * s; j += 0.5) { q(g, h2(ccx + d[0] * s + j * (d[0] < 0 ? -0.25 : 0.25)), h2(top + 1 + j), n === 1 ? '#8a6a34' : '#a8844a'); } });
      // 10 fronds in two layers: the back ones darker, the front ones lit
      var back = [-2.75, -2.05, -1.55, -1.05, -0.35], front = [-3.25, -2.45, -1.85, -1.25, -0.65, 0.1];
      back.forEach(function (a0, i) { var a = a0 + sway * (0.6 + 0.4 * Math.sin(i)); frond(g, ccx, top, a, (14.5 + (i % 2) * 1.5) * s * (dry ? 0.85 : 1), (0.45 + Math.abs(Math.cos(a)) * 0.45) * (dry ? 1.9 : 1), C0); });
      if (fruit === 'flower') [[-2, 1], [2, 1.5], [0, 2]].forEach(function (d) { var x2 = Math.round(ccx + d[0] * s), y2 = Math.round(top + d[1] * s); f(g, x2 - 1, y2 - 0.5, 2.5, 3.5, P.outline); f(g, x2 - 0.5, y2, 1.5, 2.5, '#efe2b0'); q(g, x2, y2 + 2.5, '#d8c890'); q(g, x2 - 0.5, y2, '#fff6d8'); });
      else if (fruit && !dry) [[-3, 1.5], [2.5, 2], [-0.2, 2.8]].forEach(function (d, n) {          // dates: hanging bunches, amber and russet
        var x3 = Math.round(ccx + d[0] * s), y3 = Math.round(top + d[1] * s), col = fruit === 'unripe' ? ['#3a5a18', '#5a8a2a', '#7aaa3a', '#a8cc5a'] : (n === 1 ? ['#6e2a10', '#a4481e', '#c8642a', '#e89a4a'] : ['#7a3a10', '#c46a26', '#e09040', '#f6c060']);   // v2.4.1 'unripe' = small green bunches
        f(g, x3 + 0.5, y3 - 1.5, 0.5, 2, '#d8a040');
        ell(g, x3 + 0.5, y3 + 1.6, 2.3, 2.6, P.outline); ell(g, x3 + 0.5, y3 + 1.6, 1.8, 2.1, col[1]);
        for (var dd = 0; dd < 6; dd++) q(g, x3 - 0.5 + (dd % 3) * 0.75, y3 + 0.5 + Math.floor(dd / 3) * 1.25, dd % 2 ? col[2] : col[3]);
        q(g, x3 + 1.5, y3 + 2.8, col[0]);
      });
      front.forEach(function (a0, i) { if (dry && i % 2) return; var a = a0 + sway * (0.6 + 0.4 * Math.cos(i)); frond(g, ccx, top, a, (15.5 + (i % 3) * 1.4) * s * (dry ? 0.85 : 1), (0.5 + Math.abs(Math.cos(a)) * 0.4) * (dry ? 1.9 : 1), C1); });
      ell(g, ccx, top, 1.6, 1.1, C0[0]); q(g, ccx - 0.5, top - 0.5, C1[3]);                // the heart of the crown
    });
    // a soft round shadow: under the crown (leaning right, as the light comes from the top-left) and at the foot
    if (!ctx.canvas || ctx.canvas.id !== 'stand' && ctx.canvas.id !== 'half') { ctx.fillStyle = 'rgba(70,40,20,0.13)'; ctx.beginPath(); ctx.ellipse(cx + 6 * s, by - 1, 11 * s, 3.4 * s, 0, 0, Math.PI * 2); ctx.fill(); }
    shadow(ctx, cx + 1, by - 0.5, 4 * s, 1.5 * s, 0.26);
    put(ctx, c, cx - W / 2, by - H);
  };

  /* ======================= the ghaf and the sidr ======================= */
  /* a canopy of 3-4 leaf clusters: dark underside, bright top-left, a scalloped leafy edge */
  function cluster(g, x, y, rx, ry, G, seed) {
    var i, a;
    for (i = 0; i < 16; i++) { a = i / 16 * Math.PI * 2; ell(g, x + Math.cos(a) * rx * 0.86, y + Math.sin(a) * ry * 0.86, 2.4, 1.9, P.outline); }
    ell(g, x, y, rx + 0.6, ry + 0.6, P.outline);
    ell(g, x, y, rx, ry, G[0]);
    for (i = 0; i < 16; i++) { a = i / 16 * Math.PI * 2; ell(g, x + Math.cos(a) * rx * 0.86, y + Math.sin(a) * ry * 0.86, 1.9, 1.4, Math.sin(a) > 0.2 ? G[0] : (Math.cos(a) + Math.sin(a) < -0.4 ? G[2] : G[1])); }
    ell(g, x - rx * 0.12, y - ry * 0.15, rx * 0.8, ry * 0.7, G[1]);
    ell(g, x - rx * 0.3, y - ry * 0.35, rx * 0.5, ry * 0.42, G[2]);
    ell(g, x - rx * 0.45, y - ry * 0.52, rx * 0.22, ry * 0.18, G[3]);
    for (i = 0; i < 9; i++) {                                                         // leaf texture: small light and dark speckles
      var px = h2(x + (hash(i, seed, 970) - 0.5) * rx * 1.5), py = h2(y + (hash(seed, i, 971) - 0.5) * ry * 1.4), lit = (px - x) / rx + (py - y) / ry < -0.2;
      q(g, px, py, lit ? G[3] : G[0]); q(g, px + 0.5, py, lit ? G[2] : G[0]);
    }
  }
  function branch(g, x0, y0, x1, y1, w, Tr) {
    var n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
    for (var i = 0; i <= n; i++) { var k = i / n, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k, ww = w * (1 - k * 0.45); f(g, h2(x - ww / 2) - 0.5, h2(y) - 0.5, ww + 1, 1.5, P.outline); }
    for (i = 0; i <= n; i++) { var k2 = i / n, x2 = x0 + (x1 - x0) * k2, y2 = y0 + (y1 - y0) * k2, w2 = w * (1 - k2 * 0.45); f(g, h2(x2 - w2 / 2), h2(y2), w2, 0.5, Tr[2]); q(g, h2(x2 - w2 / 2), h2(y2), Tr[3]); }
  }
  Art.ghaf = function (ctx, tx, ty) {
    var sidr = OD.Map && OD.Map.id === 'falaj', wl = wind();
    var cx = tx * TS + 8, by = ty * TS + 15, frame = Math.floor(now() * (1 + wl * 1.6) + tx) % 2;
    var c = sprite('gTree' + (sidr ? 'S' : 'G') + frame + season(), 56, 46, function (g) {
      var Tr = P.trunk, G = sidr ? ['#2c5426', '#3f6e2e', '#5a8c3c', '#82b456'] : AO.grassRamp().map(function (x, i) { return mix(x, ['#2e5a26', '#46762e', '#64963c', '#90c05c'][i], 0.55); });
      var sw = frame ? 0.5 : 0;
      // the trunk (outlined, bark lines) and the branches that hold the clusters
      f(g, 24.5, 27.5, 6, 16, P.outline); f(g, 25, 28, 5, 15, Tr[2]); f(g, 25, 28, 1, 15, Tr[3]); f(g, 29, 29, 1, 14, Tr[1]);
      for (var b = 0; b < 5; b++) { q(g, 26.5, 30 + b * 2.5, Tr[1]); q(g, 27.5, 31 + b * 2.5, Tr[0]); }
      ell(g, 27.5, 43.2, 4.5, 1.1, Tr[1]); f(g, 23, 43.5, 9, 0.5, Tr[0]);
      var C = sidr ? [[17, 20, 10, 7.5], [38, 19, 10, 7.5], [27.5, 10.5, 11.5, 8]] : [[14, 19, 11, 6.5], [41, 18, 11.5, 6.5], [27.5, 11, 14, 7], [28, 22, 9, 5]];
      branch(g, 27, 29, C[0][0] + 2, C[0][1] + 2, 2.6, Tr); branch(g, 28, 29, C[1][0] - 2, C[1][1] + 2, 2.6, Tr); branch(g, 27.5, 29, C[2][0], C[2][1] + 3, 2.4, Tr);
      // the clusters, from the back (top) to the front (bottom)
      C.slice().sort(function (p, q2) { return p[1] - q2[1]; }).forEach(function (k, i) { cluster(g, k[0] + (i % 2 ? sw : -sw), k[1], k[2], k[3], G, i + (sidr ? 10 : 0)); });
      // a few branches showing between the clusters
      f(g, 21.5, 24.5, 2.5, 1, Tr[1]); f(g, 32, 24, 2.5, 1, Tr[1]);
      if (sidr) for (var j = 0; j < 14; j++) {                                     // nabq: small orange fruit that pop out
        var cl = C[j % 3], a = hash(j, 7, 304) * Math.PI * 2, r = 0.35 + hash(j, 8, 305) * 0.5;
        var fx = h2(cl[0] + Math.cos(a) * cl[2] * r), fy = h2(cl[1] + Math.sin(a) * cl[3] * r);
        ell(g, fx + 0.5, fy + 0.5, 1.3, 1.2, P.outline); ell(g, fx + 0.5, fy + 0.5, 0.9, 0.8, '#d8862a'); q(g, fx, fy, '#f6c25a');
      }
      else if (season() === 'spring') for (var k2 = 0; k2 < 12; k2++) q(g, Math.round(8 + hash(k2, 5, 302) * 40), Math.round(6 + hash(k2, 6, 303) * 16), '#f0e6a0');   // tiny pale flowers
    });
    shadow(ctx, cx + 4, by - 1, sidr ? 18 : 23, 6, 0.24);
    put(ctx, c, cx - 28, by - 46);
  };

  /* ======================= small bushes and reeds ======================= */
  AO.bush = function (ctx, x, y) {
    var G = AO.grassRamp().map(function (c) { return mix(c, '#6a7a38', 0.2); });
    shadow(ctx, x + 4, y + 3.2, 5, 1.4, 0.24);
    var parts = [[1.6, 2, 2.2, 1.7], [5.4, 2.2, 2.2, 1.6], [3.4, 1, 2.8, 2.1]];
    parts.forEach(function (b) { ell(ctx, x + b[0], y + b[1], b[2] + 0.6, b[3] + 0.6, P.outline); });
    parts.forEach(function (b) {
      ell(ctx, x + b[0], y + b[1], b[2], b[3], G[0]);
      ell(ctx, x + b[0] - 0.4, y + b[1] - 0.4, b[2] * 0.75, b[3] * 0.65, G[1]);
      ell(ctx, x + b[0] - b[2] * 0.35, y + b[1] - b[3] * 0.45, b[2] * 0.35, b[3] * 0.3, G[2]);
    });
    q(ctx, x + 2.5, y - 0.5, G[3]); q(ctx, x + 1, y + 1, G[3]);
  };
  AO.reeds = function (ctx, x, y) {
    var C = ['#4a6a26', '#6a8c32', '#8cae46', '#b2cc64'];
    f(ctx, x - 1.5, y + 0.5, 8, 0.5, 'rgba(40,40,20,0.3)');
    for (var i = 0; i < 7; i++) {
      var hgt = 5 + (i * 5) % 4 + (i === 3 ? 2 : 0), bx = x - 0.5 + i * 0.85, lean = (i - 3) * 0.12, j;
      for (j = 0; j <= hgt; j += 0.5) q(ctx, h2(bx + lean * j), h2(y - j), j > hgt - 1.5 ? C[3] : (i % 2 ? C[1] : C[2]));
      if (i % 3 === 1) for (j = 1; j < 4; j += 0.5) q(ctx, h2(bx + 0.5 + j * 0.5), h2(y - 2 - j * 0.6), C[i % 2 ? 2 : 1]);    // a bent leaf
      if (i % 2 === 0) {                                                           // a cattail, outlined
        var tx = h2(bx + lean * hgt) - 0.25, ty = h2(y - hgt - 2);
        f(ctx, tx - 0.25, ty, 1.5, 2.5, '#5a3418'); f(ctx, tx, ty, 1, 2, '#8a5a2e'); q(ctx, tx, ty, '#c08a50'); q(ctx, tx + 0.25, ty - 1, C[2]);
      }
    }
  };
})(window.OD);
