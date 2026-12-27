/* Oasis Days — all art, drawn in code with plain rectangles (pixel-art style).
 * Every function draws at whole-pixel positions on the 320x240 world canvas. */
(function (OD) {
  'use strict';
  var TS = OD.TILE;

  var PAL = {
    outline: '#3b2a1e',
    robe: '#f3f0e6', robeShade: '#d5cfbf',
    skin: '#c58c5c', skinShade: '#a8714a', eye: '#2a1a10', beard: '#4a3020',
    agal: '#1e1e22', sandal: '#5a3820',
    sand: '#e9cf96', sandDark: '#d8b979', sandLight: '#f5e2b4',
    field: '#dcb67c', fieldDark: '#c9a066', fieldLight: '#e8c890', fieldEdge: '#bf9459',
    soil: '#9a6a3e', soilDark: '#7d5230', soilLight: '#ad7c4c',
    wetSoil: '#5e3f24', wetDark: '#4b311b', wetLight: '#6e4a2c',
    grass1: '#7fae4a', grass2: '#5f8f34', grass3: '#9cc85c',
    stone: '#b39567', stoneDark: '#8f744c', stoneLight: '#cdb184',
    water: '#3a9cc2', waterDark: '#2f86ad', waterLight: '#9adcf0',
    fence: '#c79a5a', fenceDark: '#a87b40', fenceLight: '#e0b878', fenceShadow: '#7a5528',
    wood: '#9b6a3c', woodDark: '#7a4f2a', woodLight: '#b9854f',
    trunk: '#8a5a32', trunkDark: '#6b4325', trunkLight: '#a5713f',
    frond: '#4e8f2f', frondDark: '#356b22', frondLight: '#6fae3c',
    date: '#c4661c', dateDark: '#8e3c10',
    rock: '#9a8f84', rockDark: '#7c726a', rockLight: '#bdb3a6'
  };
  OD.PAL = PAL;

  function rect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function px(ctx, x, y, c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); }
  function line(ctx, x0, y0, x1, y1, c, thick) {
    ctx.fillStyle = c;
    var dx = x1 - x0, dy = y1 - y0, n = Math.max(Math.abs(dx), Math.abs(dy), 1);
    for (var i = 0; i <= n; i++) {
      ctx.fillRect(Math.round(x0 + dx * i / n), Math.round(y0 + dy * i / n), thick || 1, 1);
    }
  }
  /* stable pseudo-random number in [0,1) for a tile */
  function hash(x, y, s) {
    var h = (x * 374761393 + y * 668265263 + (s || 0) * 982451653) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
  }

  var Art = OD.Art = { rect: rect, px: px, line: line, hash: hash };

  /* ---------- ground ---------- */
  function speckle(ctx, x, y, tx, ty, n, c, salt) {
    for (var i = 0; i < n; i++) {
      px(ctx, x + Math.floor(hash(tx, ty, salt + i * 2) * TS), y + Math.floor(hash(tx, ty, salt + i * 2 + 1) * TS), c);
    }
  }
  Art.sand = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS;
    rect(ctx, x, y, TS, TS, PAL.sand);
    speckle(ctx, x, y, tx, ty, 6, PAL.sandDark, 10);
    speckle(ctx, x, y, tx, ty, 3, PAL.sandLight, 40);
    if (hash(tx, ty, 7) < 0.25) { // little ripple of wind-blown sand
      var rx = x + 3 + Math.floor(hash(tx, ty, 8) * 8), ry = y + 3 + Math.floor(hash(tx, ty, 9) * 10);
      rect(ctx, rx, ry, 4, 1, PAL.sandDark); rect(ctx, rx + 1, ry - 1, 2, 1, PAL.sandLight);
    }
  };
  Art.field = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS, T = OD.Map.T;
    rect(ctx, x, y, TS, TS, PAL.field);
    speckle(ctx, x, y, tx, ty, 7, PAL.fieldDark, 60);
    speckle(ctx, x, y, tx, ty, 3, PAL.fieldLight, 90);
    // soft border around the plot so the player sees where digging works
    if (OD.Map.get(tx, ty - 1) !== T.FIELD) rect(ctx, x, y, TS, 1, PAL.fieldEdge);
    if (OD.Map.get(tx, ty + 1) !== T.FIELD) rect(ctx, x, y + TS - 1, TS, 1, PAL.fieldEdge);
    if (OD.Map.get(tx - 1, ty) !== T.FIELD) rect(ctx, x, y, 1, TS, PAL.fieldEdge);
    if (OD.Map.get(tx + 1, ty) !== T.FIELD) rect(ctx, x + TS - 1, y, 1, TS, PAL.fieldEdge);
  };
  Art.grass = function (ctx, tx, ty) {
    Art.sand(ctx, tx, ty);
    var x = tx * TS, y = ty * TS;
    for (var i = 0; i < 7; i++) {
      var gx = x + 1 + Math.floor(hash(tx, ty, 100 + i) * 13), gy = y + 3 + Math.floor(hash(tx, ty, 120 + i) * 11);
      var c = i % 3 === 0 ? PAL.grass3 : (i % 3 === 1 ? PAL.grass1 : PAL.grass2);
      rect(ctx, gx, gy, 1, 3, c); px(ctx, gx - 1, gy + 1, c); px(ctx, gx + 1, gy, c);
    }
  };
  Art.rock = function (ctx, tx, ty) {
    Art.sand(ctx, tx, ty);
    var x = tx * TS, y = ty * TS;
    rect(ctx, x + 2, y + 12, 12, 2, 'rgba(90,60,30,0.25)');
    rect(ctx, x + 3, y + 6, 10, 7, PAL.rockDark);
    rect(ctx, x + 4, y + 5, 8, 7, PAL.rock);
    rect(ctx, x + 5, y + 5, 4, 2, PAL.rockLight);
    px(ctx, x + 10, y + 9, PAL.rockDark); px(ctx, x + 6, y + 10, PAL.rockDark);
  };
  Art.fence = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS;
    rect(ctx, x, y, TS, TS, PAL.fence);
    for (var i = 0; i < TS; i += 2) rect(ctx, x + i, y + 1, 1, TS - 3, PAL.fenceDark);
    rect(ctx, x, y, TS, 2, PAL.fenceLight);
    rect(ctx, x, y + 6, TS, 1, PAL.fenceShadow); // binding ropes
    rect(ctx, x, y + 11, TS, 1, PAL.fenceShadow);
    rect(ctx, x, y + TS - 2, TS, 2, PAL.fenceShadow);
    for (var j = 1; j < TS; j += 4) px(ctx, x + j, y - 0, PAL.fenceDark); // frond tips
    if (OD.Map.wet(tx - 1, ty) || OD.Map.wet(tx + 1, ty) || OD.Map.wet(tx, ty + 1) || OD.Map.wet(tx, ty - 1)) {
      // culvert where the falaj passes under the wall
      rect(ctx, x + 3, y + 8, 10, 8, PAL.stoneDark);
      rect(ctx, x + 4, y + 9, 8, 7, PAL.waterDark);
      rect(ctx, x + 4, y + 9, 8, 1, '#1d4f66');
    }
  };

  /* Build the static ground layer once. */
  Art.buildGround = function () {
    var c = document.createElement('canvas');
    c.width = OD.VIEW_W; c.height = OD.VIEW_H;
    var ctx = c.getContext('2d'), T = OD.Map.T;
    for (var ty = 0; ty < OD.MAP_H; ty++) {
      for (var tx = 0; tx < OD.MAP_W; tx++) {
        var t = OD.Map.get(tx, ty);
        if (t === T.FIELD) Art.field(ctx, tx, ty);
        else if (t === T.GRASS) Art.grass(ctx, tx, ty);
        else if (t === T.FENCE) Art.fence(ctx, tx, ty);
        else if (t === T.ROCK) Art.rock(ctx, tx, ty);
        else if (t === T.PALM) { Art.grass(ctx, tx, ty); }
        else Art.sand(ctx, tx, ty);
      }
    }
    return c;
  };

  /* Animated water with stone banks; banks only on sides not joined to more water. */
  Art.water = function (ctx, tx, ty, time) {
    var x = tx * TS, y = ty * TS, W = OD.Map.wet;
    var L = W(tx - 1, ty) || tx === 0 || OD.Map.get(tx - 1, ty) === OD.Map.T.FENCE && W(tx + 1, ty);
    var R = W(tx + 1, ty) || OD.Map.get(tx + 1, ty) === OD.Map.T.FENCE && W(tx - 1, ty);
    var U = W(tx, ty - 1), D = W(tx, ty + 1);
    rect(ctx, x, y, TS, TS, PAL.stone);
    var l = L ? 0 : 3, r = R ? 0 : 3, u = U ? 0 : 3, d = D ? 0 : 3;
    if (!U) { rect(ctx, x, y, TS, 1, PAL.stoneLight); }
    if (!D) { rect(ctx, x, y + TS - 1, TS, 1, PAL.stoneDark); }
    for (var i = 0; i < 3; i++) px(ctx, x + Math.floor(hash(tx, ty, 300 + i) * TS), y + Math.floor(hash(tx, ty, 310 + i) * TS), PAL.stoneDark);
    rect(ctx, x + l, y + u, TS - l - r, TS - u - d, PAL.water);
    rect(ctx, x + l, y + u, TS - l - r, 1, PAL.waterDark);
    var horizontal = L || R;
    for (var k = 0; k < 3; k++) {
      var off = (hash(tx, ty, 400 + k) * TS + time * 6 * (k + 1) * 0.5) % TS;
      var a = Math.floor(off), b = 4 + Math.floor(hash(tx, ty, 410 + k) * 8);
      if (horizontal) {
        if (b >= u && b < TS - d - 1) rect(ctx, x + Math.max(l, Math.min(TS - r - 2, a)), y + b, 2, 1, PAL.waterLight);
      } else {
        if (b >= l && b < TS - r - 1) rect(ctx, x + b, y + Math.max(u, Math.min(TS - d - 2, a)), 1, 2, PAL.waterLight);
      }
    }
  };
  Art.bridge = function (ctx, tx, ty, time) {
    if (OD.Map.bridgeWet(tx, ty)) Art.water(ctx, tx, ty, time); else Art.dry(ctx, tx, ty);
    var x = tx * TS, y = ty * TS;
    rect(ctx, x + 2, y - 1, 12, TS + 2, PAL.woodDark);
    for (var i = 0; i < TS + 1; i += 3) rect(ctx, x + 3, y + i, 10, 2, i % 2 ? PAL.wood : PAL.woodLight);
    rect(ctx, x + 2, y - 1, 1, TS + 2, '#5a3820');
    rect(ctx, x + 13, y - 1, 1, TS + 2, '#5a3820');
  };

  /* ---------- dug soil ---------- */
  Art.soil = function (ctx, tx, ty, wet) {
    var x = tx * TS, y = ty * TS;
    var base = wet ? PAL.wetSoil : PAL.soil, dark = wet ? PAL.wetDark : PAL.soilDark, light = wet ? PAL.wetLight : PAL.soilLight;
    rect(ctx, x + 1, y + 1, TS - 2, TS - 2, base);
    for (var r = 3; r < TS - 2; r += 4) { rect(ctx, x + 2, y + r, TS - 4, 1, dark); rect(ctx, x + 2, y + r - 1, TS - 4, 1, light); }
    if (wet) { px(ctx, x + 4, y + 5, '#7aa8c0'); px(ctx, x + 11, y + 10, '#7aa8c0'); }
  };

  /* ---------- date palm ---------- */
  /* cx: centre x, by: ground y, trunkH: trunk height, s: crown size (0.4..1), fruit: dates hanging */
  Art.palm = function (ctx, cx, by, trunkH, s, fruit) {
    rect(ctx, cx - 6, by - 2, 13, 2, 'rgba(70,45,20,0.25)');
    var top = by - trunkH;
    for (var yy = 0; yy < trunkH; yy++) {
      var y = by - 1 - yy, w = yy < 2 ? 5 : 4, lx = cx - 2 - (yy < 2 ? 1 : 0) + (yy > trunkH * 0.6 ? 1 : 0) * 0;
      rect(ctx, lx, y, w, 1, PAL.trunk);
      px(ctx, lx + w - 1, y, PAL.trunkDark);
      if (yy % 3 === 0) { px(ctx, lx + (yy % 6 ? 0 : 2), y, PAL.trunkDark); px(ctx, lx + 1 + (yy % 6 ? 2 : 0), y, PAL.trunkLight); }
    }
    var fr = [[-10, 2], [-8, -4], [-4, -8], [1, -9], [6, -6], [10, -1], [-7, 6], [8, 5]];
    for (var i = 0; i < fr.length; i++) {
      var ex = Math.round(fr[i][0] * s), ey = Math.round(fr[i][1] * s);
      var mx = Math.round(ex * 0.6), my = Math.round(ey * 0.6) - (ey < 2 ? 2 : 0);
      var c = i % 2 ? PAL.frond : PAL.frondLight;
      line(ctx, cx + 1, top + 1, cx + mx, top + my + 1, PAL.frondDark);
      line(ctx, cx, top, cx + mx, top + my, c);
      line(ctx, cx + mx, top + my, cx + ex, top + ey + 3, c);
      line(ctx, cx + mx, top + my + 1, cx + ex, top + ey + 4, PAL.frondDark);
    }
    rect(ctx, cx - 1, top - 1, 3, 3, PAL.trunkDark);
    if (fruit) {
      [[-4, 2], [2, 2]].forEach(function (o) {
        var fx = cx + o[0], fy = top + o[1];
        rect(ctx, fx, fy, 3, 3, PAL.date); px(ctx, fx + 1, fy + 3, PAL.date);
        px(ctx, fx, fy, PAL.dateDark); px(ctx, fx + 2, fy + 2, PAL.dateDark); px(ctx, fx + 1, fy + 1, '#e99a4a');
      });
    }
  };

  /* ---------- the tent (bedouin style, 32 x 32) ---------- */
  Art.tent = function (ctx, x, y, time) {
    rect(ctx, x + 1, y + 29, 30, 3, 'rgba(70,45,20,0.25)');
    // ropes
    line(ctx, x + 3, y + 4, x, y + 28, '#8a6a44'); line(ctx, x + 28, y + 4, x + 31, y + 28, '#8a6a44');
    // roof
    for (var r = 0; r < 10; r++) {
      var inset = Math.max(0, 6 - r);
      rect(ctx, x + 1 + inset, y + 3 + r, 30 - inset * 2, 1, r % 2 ? '#4b3326' : '#5a3e2d');
    }
    rect(ctx, x + 7, y + 3, 18, 1, '#6e4e38');
    // woven band (sadu-style triangles)
    rect(ctx, x + 1, y + 13, 30, 3, '#e6d6b0');
    for (var i = 0; i < 30; i += 4) { rect(ctx, x + 1 + i, y + 13, 2, 1, '#a8322a'); px(ctx, x + 2 + i, y + 14, '#a8322a'); rect(ctx, x + 3 + i, y + 15, 2, 1, '#2b1d14'); }
    // walls
    rect(ctx, x + 2, y + 16, 28, 13, '#3f2b20');
    for (var j = 4; j < 28; j += 5) rect(ctx, x + 2 + j, y + 16, 1, 13, '#4b3326');
    // doorway with a red rug inside
    rect(ctx, x + 11, y + 17, 10, 12, '#1b120c');
    rect(ctx, x + 12, y + 25, 8, 4, '#9c2f24');
    px(ctx, x + 14, y + 26, '#e6d6b0'); px(ctx, x + 17, y + 27, '#e6d6b0'); px(ctx, x + 15, y + 27, '#d9a441');
    rect(ctx, x + 10, y + 16, 1, 13, '#6e4e38'); rect(ctx, x + 21, y + 16, 1, 13, '#6e4e38');
    // poles
    rect(ctx, x + 2, y + 2, 1, 27, '#8a6a44'); rect(ctx, x + 29, y + 2, 1, 27, '#8a6a44');
    // lantern
    var flick = (Math.sin(time * 9) > 0.6) ? '#ffd36a' : '#f2b340';
    rect(ctx, x + 24, y + 17, 3, 1, '#2b1d14'); rect(ctx, x + 24, y + 18, 3, 3, flick); rect(ctx, x + 24, y + 21, 3, 1, '#2b1d14');
  };

  /* ---------- the souq stall (48 x 32) ---------- */
  Art.stall = function (ctx, x, y, time) {
    rect(ctx, x + 1, y + 29, 46, 3, 'rgba(70,45,20,0.25)');
    rect(ctx, x + 2, y + 4, 2, 26, '#6e4527'); rect(ctx, x + 44, y + 4, 2, 26, '#6e4527');
    rect(ctx, x + 4, y + 9, 40, 11, '#c9a46a');
    for (var i = 6; i < 44; i += 6) rect(ctx, x + i, y + 9, 1, 11, '#b8935c');
    // merchant (red-checked headcloth to tell them apart from the player)
    var bx = x + 21, by = y + 8;
    rect(ctx, bx - 1, by - 1, 10, 9, PAL.outline);
    rect(ctx, bx, by, 8, 8, '#f3f0e6');
    for (var k = 0; k < 8; k += 2) { px(ctx, bx + k, by, '#c94a3a'); px(ctx, bx + k + 1, by + 2, '#c94a3a'); }
    rect(ctx, bx, by + 1, 8, 1, PAL.agal);
    rect(ctx, bx + 1, by + 3, 6, 4, PAL.skin);
    px(ctx, bx + 2, by + 4, PAL.eye); px(ctx, bx + 5, by + 4, PAL.eye);
    rect(ctx, bx + 1, by + 5, 6, 3, '#e8e4dc');   // Uncle Saeed's white beard
    rect(ctx, bx + 3, by + 5, 2, 1, '#b07a5a');
    rect(ctx, bx - 2, by + 8, 12, 4, '#f3f0e6');
    // counter
    rect(ctx, x + 1, y + 19, 46, 11, '#9a6436');
    rect(ctx, x + 1, y + 19, 46, 2, '#c08450');
    rect(ctx, x + 1, y + 24, 46, 1, '#7c4e2a');
    for (var j = 8; j < 46; j += 10) rect(ctx, x + j, y + 21, 1, 9, '#7c4e2a');
    // produce baskets on the counter
    function basket(bx2) { rect(ctx, bx2, y + 16, 8, 3, '#b07a3a'); rect(ctx, bx2, y + 16, 8, 1, '#d09a52'); }
    basket(x + 5); rect(ctx, x + 6, y + 14, 2, 2, '#e0402a'); rect(ctx, x + 9, y + 13, 2, 3, '#e0402a'); px(ctx, x + 7, y + 14, '#ff8a6a');
    basket(x + 13); rect(ctx, x + 14, y + 12, 6, 4, '#3f9a4a'); px(ctx, x + 15, y + 12, '#8de08a'); px(ctx, x + 18, y + 13, '#8de08a');
    rect(ctx, x + 32, y + 13, 7, 6, '#2f7a2f'); rect(ctx, x + 34, y + 13, 1, 6, '#1f5a1f'); rect(ctx, x + 37, y + 13, 1, 6, '#1f5a1f'); px(ctx, x + 33, y + 14, '#7cc07c');
    basket(x + 39); rect(ctx, x + 40, y + 14, 6, 2, PAL.date); px(ctx, x + 41, y + 14, PAL.dateDark); px(ctx, x + 44, y + 15, PAL.dateDark);
    // striped awning with scalloped edge
    rect(ctx, x, y, 48, 1, '#1f5f5e');
    for (var s = 0; s < 48; s += 6) {
      var c = (s / 6) % 2 ? '#efe2c2' : '#2a8c8a';
      rect(ctx, x + s, y + 1, 6, 7, c);
      rect(ctx, x + s + 1, y + 8, 4, 1, c);
      rect(ctx, x + s + 2, y + 9, 2, 1, c);
    }
    // lantern
    var flick = (Math.sin(time * 8 + 1) > 0.6) ? '#ffd36a' : '#f2b340';
    rect(ctx, x + 5, y + 10, 3, 1, '#2b1d14'); rect(ctx, x + 5, y + 11, 3, 3, flick); rect(ctx, x + 5, y + 14, 3, 1, '#2b1d14');
  };

  /* ---------- crops (drawn inside one 16x16 tile, x,y = tile top-left) ---------- */
  Art.crop = function (ctx, type, stage, x, y, time) {
    var cx = x + 8, gy = y + 13;
    if (type === 'dates') {
      if (stage === 0) { line(ctx, cx, gy, cx - 3, gy - 4, PAL.frond); line(ctx, cx, gy, cx + 3, gy - 4, PAL.frondLight); line(ctx, cx, gy, cx, gy - 5, PAL.frond); rect(ctx, cx - 1, gy - 1, 3, 2, PAL.trunk); return; }
      if (stage === 1) {
        rect(ctx, cx - 2, gy - 2, 5, 3, PAL.trunk);
        [[-6, -4], [-4, -8], [0, -9], [4, -8], [6, -4]].forEach(function (f, i) { line(ctx, cx, gy - 1, cx + f[0], gy + f[1], i % 2 ? PAL.frond : PAL.frondLight); });
        return;
      }
      Art.palm(ctx, cx, gy + 2, stage === 2 ? 16 : 20, stage === 2 ? 0.8 : 1, stage >= 3);
      return;
    }
    if (stage === 0) { // seeds just planted
      px(ctx, x + 5, y + 7, '#4a2e16'); px(ctx, x + 9, y + 9, '#4a2e16'); px(ctx, x + 7, y + 11, '#4a2e16');
      px(ctx, x + 7, y + 6, '#7cc04a');
      return;
    }
    if (type === 'mint') {
      if (stage === 1) { rect(ctx, cx, gy - 4, 1, 4, '#3f9a4a'); rect(ctx, cx - 2, gy - 4, 2, 2, '#5cc46a'); rect(ctx, cx + 1, gy - 5, 2, 2, '#5cc46a'); return; }
      if (stage === 2) { rect(ctx, cx - 3, gy - 6, 7, 6, '#3f9a4a'); rect(ctx, cx - 2, gy - 7, 2, 2, '#5cc46a'); rect(ctx, cx + 1, gy - 6, 2, 2, '#6cd27a'); return; }
      rect(ctx, cx - 5, gy - 8, 11, 8, '#3f9a4a');
      rect(ctx, cx - 4, gy - 9, 9, 2, '#5cc46a');
      [[-4, -7], [-1, -9], [2, -6], [3, -9], [-3, -3], [1, -3]].forEach(function (p) { rect(ctx, cx + p[0], gy + p[1], 2, 2, '#8de08a'); });
      px(ctx, cx - 1, gy - 10, '#c9a0dc'); px(ctx, cx + 3, gy - 10, '#c9a0dc');
      return;
    }
    if (type === 'tomato') {
      if (stage === 1) { rect(ctx, cx, gy - 6, 1, 6, '#3e8a36'); rect(ctx, cx - 3, gy - 5, 3, 2, '#5aa84a'); rect(ctx, cx + 1, gy - 7, 3, 2, '#5aa84a'); return; }
      rect(ctx, cx + 4, gy - 12, 1, 12, '#a0703c'); // stake
      rect(ctx, cx - 1, gy - 11, 2, 11, '#3e8a36');
      [[-5, -10], [1, -12], [-4, -6], [1, -7], [-3, -3], [1, -3]].forEach(function (p) { rect(ctx, cx + p[0], gy + p[1], 4, 2, '#4f9a40'); });
      var fruit = stage >= 3 ? '#e0402a' : '#9ccf4a';
      [[-4, -8], [1, -9], [-2, -4], [2, -5]].forEach(function (p) { rect(ctx, cx + p[0], gy + p[1], 2, 2, fruit); if (stage >= 3) px(ctx, cx + p[0], gy + p[1], '#ff8a6a'); });
      return;
    }
    if (type === 'watermelon') {
      if (stage === 1) { rect(ctx, cx, gy - 3, 1, 3, '#3f8f3a'); rect(ctx, cx - 3, gy - 4, 3, 2, '#5aa84a'); rect(ctx, cx + 1, gy - 4, 3, 2, '#5aa84a'); return; }
      line(ctx, x + 2, gy - 1, x + 13, gy - 3, '#3f8f3a'); line(ctx, x + 3, gy - 6, x + 12, gy - 1, '#3f8f3a');
      [[2, -3], [10, -4], [5, -7], [11, -1]].forEach(function (p) { rect(ctx, x + p[0], gy + p[1], 3, 2, '#5aa84a'); });
      if (stage === 2) { rect(ctx, cx - 1, gy - 4, 4, 3, '#3c8c3c'); px(ctx, cx, gy - 4, '#1f5a1f'); return; }
      rect(ctx, cx - 6, gy - 7, 12, 8, '#1f5a1f');
      rect(ctx, cx - 5, gy - 8, 10, 10, '#2f7a2f');
      for (var i = -4; i < 5; i += 3) rect(ctx, cx + i, gy - 8, 1, 10, '#1f5a1f');
      rect(ctx, cx - 4, gy - 7, 2, 2, '#7cc07c');
      return;
    }
    Art.genericCrop(ctx, OD.CROPS[type], stage, x, y);
  };

  /* Any crop without its own drawing above is drawn from its "look" in data.js. */
  Art.genericCrop = function (ctx, def, stage, x, y) {
    var look = def.look || {}, leaf = look.leaf || '#4f9a40', fruit = look.fruit || def.color || '#e0a030';
    var style = look.style || 'bush', cx = x + 8, gy = y + 13, last = def.stageDays.length;
    if (stage === 1) { rect(ctx, cx, gy - 4, 1, 4, leaf); rect(ctx, cx - 2, gy - 4, 2, 2, leaf); rect(ctx, cx + 1, gy - 5, 2, 2, leaf); return; }
    var ripe = stage >= last;
    if (style === 'stake') {
      rect(ctx, cx + 4, gy - 12, 1, 12, '#a0703c');
      rect(ctx, cx - 1, gy - 11, 2, 11, leaf);
      [[-5, -10], [1, -12], [-4, -6], [1, -7], [-3, -3], [1, -3]].forEach(function (p) { rect(ctx, cx + p[0], gy + p[1], 4, 2, leaf); });
      if (stage >= 2) [[-3, -9], [2, -10], [-2, -5]].forEach(function (p) { rect(ctx, cx + p[0], gy + p[1], 1, ripe ? 4 : 2, fruit); });
      if (ripe) { px(ctx, cx - 3, gy - 9, '#ffffff'); }
    } else if (style === 'vine') {
      line(ctx, x + 2, gy - 1, x + 13, gy - 3, leaf); line(ctx, x + 3, gy - 6, x + 12, gy - 1, leaf);
      [[2, -3], [10, -4], [5, -7], [11, -1]].forEach(function (p) { rect(ctx, x + p[0], gy + p[1], 3, 2, leaf); });
      if (stage >= 2) rect(ctx, cx - (ripe ? 4 : 1), gy - (ripe ? 6 : 4), ripe ? 8 : 4, ripe ? 6 : 3, fruit);
    } else {
      var w = ripe ? 11 : 7, h = ripe ? 8 : 6;
      rect(ctx, cx - (w >> 1), gy - h, w, h, leaf);
      if (ripe) [[-4, -7], [2, -6], [-1, -3], [3, -2]].forEach(function (p) { rect(ctx, cx + p[0], gy + p[1], 2, 2, fruit); });
    }
  };

  /* ---------- dry falaj channel: stone banks full of drifted sand and rubble ---------- */
  Art.dry = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS, ch = OD.Map.channel;
    var L = ch(tx - 1, ty) || OD.Map.get(tx - 1, ty) === OD.Map.T.FENCE, R = ch(tx + 1, ty) || OD.Map.get(tx + 1, ty) === OD.Map.T.FENCE;
    rect(ctx, x, y, TS, TS, PAL.stone);
    rect(ctx, x, y, TS, 1, PAL.stoneLight); rect(ctx, x, y + TS - 1, TS, 1, PAL.stoneDark);
    var l = L ? 0 : 3, r = R ? 0 : 3;
    rect(ctx, x + l, y + 3, TS - l - r, TS - 6, '#c9a66c');
    rect(ctx, x + l, y + 3, TS - l - r, 1, '#a8854f');
    for (var i = 0; i < 5; i++) {
      var px0 = x + l + Math.floor(hash(tx, ty, 500 + i) * (TS - l - r - 2)), py0 = y + 5 + Math.floor(hash(tx, ty, 520 + i) * 6);
      rect(ctx, px0, py0, 2, 2, i % 2 ? PAL.rockDark : PAL.rock);
    }
    px(ctx, x + 5, y + 8, '#a8854f'); px(ctx, x + 6, y + 9, '#a8854f'); px(ctx, x + 11, y + 6, '#a8854f');
    if (hash(tx, ty, 540) < 0.5) { rect(ctx, x + 3, y + 10, 1, 2, PAL.grass2); px(ctx, x + 2, y + 10, PAL.grass1); }
  };

  /* ---------- the ghaf tree: twisted trunk, wide feathery canopy ---------- */
  Art.ghaf = function (ctx, tx, ty) {
    var cx = tx * TS + 8, by = ty * TS + 15;
    ctx.fillStyle = 'rgba(40,60,20,0.10)';
    ctx.fillRect(cx - 18, by - 3, 36, 5); ctx.fillRect(cx - 14, by - 5, 28, 9);
    rect(ctx, cx - 2, by - 14, 4, 14, '#5e4128');
    rect(ctx, cx - 3, by - 3, 6, 3, '#5e4128');
    line(ctx, cx - 1, by - 10, cx - 7, by - 18, '#5e4128', 2);
    line(ctx, cx + 1, by - 11, cx + 8, by - 19, '#5e4128', 2);
    px(ctx, cx, by - 6, '#7a5a3a'); px(ctx, cx - 1, by - 9, '#3f2b1a');
    var blobs = [[-15, -22, 12, 7], [-6, -27, 14, 8], [5, -24, 13, 8], [-12, -17, 10, 5], [4, -18, 12, 5], [-3, -21, 8, 5]];
    blobs.forEach(function (b, i) {
      rect(ctx, cx + b[0], by + b[1], b[2], b[3], '#5f7d3c');
      rect(ctx, cx + b[0] + 1, by + b[1] - 1, b[2] - 2, b[3] - 1, i % 2 ? '#7d9a52' : '#6f8d46');
      for (var k = 0; k < 4; k++) px(ctx, cx + b[0] + 1 + Math.floor(hash(i, k, 600) * (b[2] - 2)), by + b[1] + Math.floor(hash(i, k, 610) * (b[3] - 1)), '#a6bf74');
    });
    // little yellow-green pods
    px(ctx, cx - 9, by - 15, '#c8c060'); px(ctx, cx + 9, by - 16, '#c8c060'); px(ctx, cx + 1, by - 19, '#c8c060');
  };

  /* ---------- villagers in the world (x = centre, y = feet) ---------- */
  Art.hessa = function (ctx, x, y, time) {
    var l = Math.round(x) - 5, t = Math.round(y) - 12, b = Math.sin(time * 3) > 0.7 ? 1 : 0;
    rect(ctx, l + 1, t + 11, 9, 2, 'rgba(60,35,15,0.3)');
    rect(ctx, l + 2, t + 5 + b, 7, 7 - b, PAL.outline);
    rect(ctx, l + 3, t + 6 + b, 5, 5 - b, '#d0457a');                 // dress
    rect(ctx, l + 3, t + 9 + b, 5, 1, '#f2c040');                     // embroidered band
    rect(ctx, l + 1, t, 9, 7, PAL.outline);
    rect(ctx, l + 2, t + 1, 7, 5, '#2a8c8a');                          // headscarf
    rect(ctx, l + 3, t + 2, 5, 4, PAL.skin);
    px(ctx, l + 4, t + 3, PAL.eye); px(ctx, l + 6, t + 3, PAL.eye); px(ctx, l + 5, t + 5, '#b0402c');
    rect(ctx, l + 3, t + 12, 2, 1, PAL.sandal); rect(ctx, l + 6, t + 12, 2, 1, PAL.sandal);
  };
  Art.rashid = function (ctx, x, y, time) {
    var l = Math.round(x) - 8, t = Math.round(y) - 16;
    rect(ctx, l + 3, t + 14, 11, 2, 'rgba(60,35,15,0.3)');
    rect(ctx, l + 3, t + 7, 10, 8, PAL.outline);
    rect(ctx, l + 4, t + 8, 8, 6, '#c8962e');                          // mustard robe
    rect(ctx, l + 4, t + 8, 2, 6, '#7a4f2a');                          // sash
    rect(ctx, l + 3, t, 10, 8, PAL.outline);
    rect(ctx, l + 4, t + 1, 8, 3, '#8a5a32');                          // turban
    rect(ctx, l + 4, t + 1, 8, 1, '#a5713f');
    rect(ctx, l + 5, t + 3, 6, 4, PAL.skin);
    px(ctx, l + 6, t + 4, PAL.eye); px(ctx, l + 9, t + 4, PAL.eye);
    rect(ctx, l + 5, t + 6, 6, 2, '#2a1a10');                          // black beard
    rect(ctx, l + 12, t + 8, 3, 5, '#7a4f2a'); rect(ctx, l + 12, t + 8, 3, 1, '#a5713f'); // bundle
    rect(ctx, l + 5, t + 14, 2, 2, PAL.sandal); rect(ctx, l + 9, t + 14, 2, 2, PAL.sandal);
  };

  /* ---------- portraits (24 x 24) for the orders board and conversations ---------- */
  Art.portrait = function (ctx, who) {
    ctx.clearRect(0, 0, 24, 24);
    var bg = { saeed: '#e9cf96', hessa: '#f6d0dc', rashid: '#cfe3e2' }[who] || '#e9cf96';
    rect(ctx, 0, 0, 24, 24, bg);
    rect(ctx, 0, 20, 24, 4, 'rgba(0,0,0,0.08)');
    if (who === 'saeed') {
      rect(ctx, 4, 18, 16, 6, '#f3f0e6');                              // kandura
      rect(ctx, 4, 3, 16, 17, '#f3f0e6');                              // ghutra
      for (var i = 4; i < 20; i += 2) { px(ctx, i, 3, '#c94a3a'); px(ctx, i + 1, 5, '#c94a3a'); px(ctx, i, 17, '#c94a3a'); }
      rect(ctx, 4, 6, 16, 2, PAL.agal);
      rect(ctx, 7, 8, 10, 9, PAL.skin);
      rect(ctx, 7, 8, 10, 1, PAL.skinShade);
      rect(ctx, 8, 10, 3, 1, '#e8e4dc'); rect(ctx, 13, 10, 3, 1, '#e8e4dc');   // white brows
      px(ctx, 9, 11, PAL.eye); px(ctx, 14, 11, PAL.eye);
      px(ctx, 8, 12, PAL.skinShade); px(ctx, 15, 12, PAL.skinShade);            // laugh lines
      rect(ctx, 7, 14, 10, 5, '#e8e4dc'); rect(ctx, 8, 19, 8, 1, '#e8e4dc');   // white beard
      rect(ctx, 10, 14, 4, 1, '#b07a5a');                                    // smile
    } else if (who === 'hessa') {
      rect(ctx, 5, 19, 14, 5, '#d0457a');
      rect(ctx, 5, 21, 14, 1, '#f2c040');
      rect(ctx, 5, 4, 14, 16, '#2a8c8a');                              // headscarf
      rect(ctx, 6, 4, 12, 1, '#4fb0ae');
      rect(ctx, 8, 7, 8, 10, PAL.skin);
      rect(ctx, 8, 7, 8, 2, '#2a1a10');                                // fringe
      rect(ctx, 9, 11, 2, 2, PAL.eye); rect(ctx, 13, 11, 2, 2, PAL.eye);
      px(ctx, 9, 11, '#ffffff'); px(ctx, 13, 11, '#ffffff');
      px(ctx, 8, 14, '#e8907a'); px(ctx, 15, 14, '#e8907a');           // cheeks
      rect(ctx, 11, 15, 2, 1, '#b0402c');
      rect(ctx, 17, 16, 4, 5, '#ffffff'); rect(ctx, 18, 17, 2, 3, '#8fd14f');  // glass of mint tea
    } else {
      rect(ctx, 3, 18, 18, 6, '#c8962e');
      rect(ctx, 3, 18, 3, 6, '#7a4f2a');
      rect(ctx, 5, 2, 14, 7, '#8a5a32');                               // turban
      rect(ctx, 5, 4, 14, 1, '#a5713f'); rect(ctx, 6, 6, 12, 1, '#6b4325');
      rect(ctx, 7, 8, 10, 10, PAL.skin);
      rect(ctx, 8, 10, 3, 1, '#2a1a10'); rect(ctx, 13, 10, 3, 1, '#2a1a10');
      px(ctx, 9, 11, PAL.eye); px(ctx, 14, 11, PAL.eye);
      rect(ctx, 7, 14, 10, 5, '#2a1a10');                              // black beard
      rect(ctx, 10, 14, 4, 1, '#b07a5a');
      px(ctx, 6, 13, '#f2c040');                                       // gold earring
    }
    rect(ctx, 0, 0, 24, 1, 'rgba(0,0,0,0.15)');
  };
  Art.portraitCanvas = function (who) {
    var c = document.createElement('canvas');
    c.width = 24; c.height = 24; c.className = 'portrait';
    Art.portrait(c.getContext('2d'), who);
    return c;
  };

  /* ---------- the opening story: four little scenes on a 160 x 90 canvas ---------- */
  Art.story = function (ctx, scene, t) {
    var W = 160, H = 90, i;
    var dusk = scene === 1;
    // sky
    var sky = dusk ? ['#f0a060', '#f6c890'] : (scene === 2 ? ['#9fd0e8', '#d8eef4'] : ['#7cc4e4', '#cfeaf4']);
    rect(ctx, 0, 0, W, 50, sky[0]); rect(ctx, 0, 30, W, 20, sky[1]);
    // sun
    var sx = dusk ? 120 : 30, sy = dusk ? 38 : 14;
    rect(ctx, sx - 5, sy - 3, 10, 6, '#ffe08a'); rect(ctx, sx - 3, sy - 5, 6, 10, '#ffe08a');
    // mountains far away (where the falaj comes from)
    for (i = 0; i < W; i++) {
      var mh = 10 + Math.round(6 * Math.sin(i / 13) + 4 * Math.sin(i / 5.3));
      rect(ctx, i, 50 - mh, 1, mh, dusk ? '#a06a58' : '#a88a78');
    }
    // dunes and ground
    rect(ctx, 0, 50, W, 40, '#e9cf96');
    for (i = 0; i < W; i += 1) { var dh = Math.round(3 * Math.sin(i / 9 + scene)); rect(ctx, i, 50 + dh, 1, 2, '#d8b979'); }
    // the falaj channel
    var green = scene === 0 || scene === 3;
    rect(ctx, 0, 66, W, 6, '#b39567');
    rect(ctx, 0, 67, W, 4, green ? '#3a9cc2' : '#c9a66c');
    if (green) for (i = 0; i < 8; i++) rect(ctx, Math.floor((i * 23 + t * 18) % W), 68, 3, 1, '#9adcf0');
    else for (i = 0; i < 10; i++) rect(ctx, (i * 17 + 5) % W, 68 + (i % 2), 2, 2, '#9a8f84');
    function palm(x, y, s, alive) {
      rect(ctx, x - 1, y - 18 * s, 3, 18 * s, '#8a5a32');
      var c1 = alive ? '#4e8f2f' : '#a89060', c2 = alive ? '#6fae3c' : '#c0a878';
      [[-9, 2], [-7, -3], [-2, -6], [3, -6], [7, -3], [9, 2]].forEach(function (f, k) {
        line(ctx, x, y - 18 * s, x + f[0] * s, y - 18 * s + f[1] * s + 3, k % 2 ? c1 : c2);
      });
    }
    function person(x, y, robe, head, small) {
      var h = small ? 8 : 11;
      rect(ctx, x - 2, y - h + 4, 5, h - 4, robe);
      rect(ctx, x - 2, y - h, 5, 4, head);
      rect(ctx, x - 1, y - h + 1, 3, 2, PAL.skin);
    }
    if (scene === 0) {
      [14, 34, 120, 142].forEach(function (x, k) { palm(x, 64, 1, true); });
      for (i = 0; i < 6; i++) rect(ctx, 50 + i * 10, 58, 8, 6, i % 2 ? '#5f8f34' : '#7fae4a');   // gardens
      rect(ctx, 96, 52, 14, 10, '#c9a46a'); rect(ctx, 94, 50, 18, 3, '#2a8c8a');              // busy souq
      person(70, 82, '#f3f0e6', '#f3f0e6'); person(80, 82, '#d0457a', '#2a8c8a'); person(104, 82, '#c8962e', '#8a5a32');
    } else if (scene === 1) {
      [20, 140].forEach(function (x) { palm(x, 64, 0.9, false); });
      var walk = (t * 6) % 40;
      for (i = 0; i < 4; i++) person(150 - walk - i * 12 + 40, 60, i % 2 ? '#f3f0e6' : '#c8962e', i % 2 ? '#f3f0e6' : '#2a8c8a', i === 3);
      // a camel carrying bundles
      var cx = 150 - walk + 6 + 40;
      rect(ctx, cx, 50, 12, 5, '#c8964e'); rect(ctx, cx + 3, 47, 5, 3, '#c8964e'); rect(ctx, cx + 11, 46, 2, 6, '#c8964e');
      rect(ctx, cx + 12, 45, 3, 2, '#c8964e'); rect(ctx, cx + 1, 55, 1, 5, '#a87a3a'); rect(ctx, cx + 9, 55, 1, 5, '#a87a3a');
      rect(ctx, cx + 2, 48, 4, 3, '#7a4f2a');
    } else if (scene === 2) {
      palm(60, 64, 1.1, true); palm(84, 62, 0.8, true);
      person(72, 80, '#f3f0e6', '#f3f0e6');
      person(80, 80, '#d0457a', '#2a8c8a', true);
      rect(ctx, 71, 72, 3, 1, '#e8e4dc');                                   // Saeed's white beard
      rect(ctx, 110, 56, 22, 10, '#4b3326'); rect(ctx, 114, 59, 6, 7, '#1b120c'); // their tent
    } else {
      palm(30, 64, 1, true); palm(128, 64, 0.9, true);
      rect(ctx, 46, 52, 22, 12, '#4b3326'); rect(ctx, 46, 55, 22, 2, '#e6d6b0'); rect(ctx, 54, 57, 6, 7, '#1b120c');  // your tent
      var bob = Math.sin(t * 6) > 0 ? 1 : 0;
      person(84, 82 - bob, '#f3f0e6', '#f3f0e6');                             // you
      rect(ctx, 86, 74 - bob, 3, 3, '#9aa2a8');                               // a hoe over the shoulder
      person(100, 82, '#f3f0e6', '#f3f0e6'); person(108, 82, '#d0457a', '#2a8c8a', true);
      if (Math.sin(t * 4) > 0) { rect(ctx, 106, 66, 4, 4, '#fff6c0'); px(ctx, 107, 67, '#e0402a'); } // Hessa waves hello
    }
  };

  /* ---------- the player (kandura + ghutra), x = centre, y = feet ---------- */
  Art.player = function (ctx, x, y, facing, walkFrame, held, actT) {
    var l = Math.round(x) - 8, t = Math.round(y) - 16;
    var b = (walkFrame === 1 || walkFrame === 3) ? 1 : 0;
    rect(ctx, l + 3, t + 14, 10, 2, 'rgba(60,35,15,0.3)');
    if (facing === 'up' && held) Art.held(ctx, held, l, t + b, facing, actT);
    // sandals
    rect(ctx, l + 5, t + 14 - (walkFrame === 1 ? 1 : 0), 2, 2, PAL.sandal);
    rect(ctx, l + 9, t + 14 - (walkFrame === 3 ? 1 : 0), 2, 2, PAL.sandal);
    // robe
    rect(ctx, l + 3, t + 7 + b, 10, 8, PAL.outline);
    rect(ctx, l + 4, t + 8 + b, 8, 6, PAL.robe);
    rect(ctx, l + 10, t + 8 + b, 2, 6, PAL.robeShade);
    if (facing === 'down') { px(ctx, l + 8, t + 9 + b, PAL.robeShade); px(ctx, l + 8, t + 10 + b, PAL.robeShade); } // tarboosha
    // head
    rect(ctx, l + 3, t + b, 10, 8, PAL.outline);
    rect(ctx, l + 4, t + 1 + b, 8, 7, PAL.robe);
    rect(ctx, l + 4, t + 2 + b, 8, 1, PAL.agal);
    if (facing === 'down') {
      rect(ctx, l + 5, t + 3 + b, 6, 4, PAL.skin);
      px(ctx, l + 6, t + 4 + b, PAL.eye); px(ctx, l + 9, t + 4 + b, PAL.eye);
      rect(ctx, l + 6, t + 6 + b, 4, 1, PAL.beard);
    } else if (facing === 'left') {
      rect(ctx, l + 4, t + 3 + b, 4, 4, PAL.skin);
      px(ctx, l + 5, t + 4 + b, PAL.eye); rect(ctx, l + 4, t + 6 + b, 2, 1, PAL.beard);
      rect(ctx, l + 9, t + 7 + b, 3, 3, PAL.robeShade);
    } else if (facing === 'right') {
      rect(ctx, l + 8, t + 3 + b, 4, 4, PAL.skin);
      px(ctx, l + 10, t + 4 + b, PAL.eye); rect(ctx, l + 10, t + 6 + b, 2, 1, PAL.beard);
      rect(ctx, l + 4, t + 7 + b, 3, 3, PAL.robeShade);
    } else {
      rect(ctx, l + 5, t + 7 + b, 6, 3, PAL.robeShade); // headcloth hanging down the back
    }
    if (facing !== 'up' && held) Art.held(ctx, held, l, t + b, facing, actT);
  };
  /* tool in hand; actT 0..1 while swinging */
  Art.held = function (ctx, item, l, t, facing, actT) {
    var hx = { down: l + 12, up: l + 2, left: l + 2, right: l + 13 }[facing], hy = t + 10;
    if (item === 'hoe') {
      var swing = actT > 0 ? Math.round(Math.sin(actT * Math.PI) * 3) : 0;
      var dir = facing === 'left' ? -1 : 1;
      line(ctx, hx, hy, hx + dir * 3, hy - 5 + swing, '#8a5a32');
      rect(ctx, hx + dir * 3 - (dir < 0 ? 2 : 0), hy - 6 + swing, 3, 2, '#9aa2a8');
    } else if (item === 'can') {
      var tip = actT > 0 ? 1 : 0;
      rect(ctx, hx - 1, hy - 1 + tip, 4, 3, '#2a8c8a'); px(ctx, hx, hy - 2 + tip, '#1f5f5e');
      rect(ctx, hx + (facing === 'left' ? -2 : 3), hy + tip, 2, 1, '#2a8c8a');
    } else if (OD.CROPS[item]) {
      rect(ctx, hx - 1, hy - 1, 3, 3, '#d8c49a'); px(ctx, hx, hy - 2, '#8a6a44');
    }
  };

  /* ---------- 16x16 icons for the hotbar, shop and HUD ---------- */
  Art.icon = function (ctx, id, opt) {
    ctx.clearRect(0, 0, 16, 16);
    if (id === 'hoe') {
      line(ctx, 3, 14, 11, 4, '#8a5a32', 2); line(ctx, 4, 14, 11, 5, '#6b4325');
      rect(ctx, 9, 1, 6, 3, '#9aa2a8'); rect(ctx, 9, 3, 6, 1, '#6e767c'); rect(ctx, 13, 4, 2, 2, '#9aa2a8');
    } else if (id === 'can') {
      var big = opt && opt.big;
      var body = big ? '#c8862a' : '#2a8c8a', dark = big ? '#8a5a1a' : '#1f5f5e', light = big ? '#f0c060' : '#6cc8c0';
      rect(ctx, 3, 6, 9, 8, dark); rect(ctx, 4, 6, 7, 7, body); rect(ctx, 5, 7, 2, 4, light);
      line(ctx, 11, 9, 15, 5, dark, 2); rect(ctx, 14, 3, 2, 2, dark);
      rect(ctx, 4, 3, 6, 1, dark); rect(ctx, 4, 3, 1, 3, dark); rect(ctx, 9, 3, 1, 3, dark);
      if (big) { rect(ctx, 6, 10, 3, 1, '#fff0c0'); }
    } else if (opt && opt.seed) {
      // seed pouch with a colour tag for the crop
      rect(ctx, 3, 5, 10, 10, '#8a6a44'); rect(ctx, 4, 5, 8, 9, '#d8c49a'); rect(ctx, 5, 3, 6, 2, '#c2ab7e');
      rect(ctx, 5, 5, 6, 1, '#8a6a44'); px(ctx, 6, 7, '#efe2c2');
      rect(ctx, 6, 9, 5, 4, OD.CROPS[id].color);
      if (id === 'watermelon') { px(ctx, 7, 9, '#1f5a1f'); px(ctx, 9, 11, '#1f5a1f'); }
      if (id === 'dates') { rect(ctx, 6, 9, 5, 4, '#4e8f2f'); px(ctx, 8, 10, PAL.date); px(ctx, 7, 11, PAL.date); }
    } else if (id === 'mint') {
      rect(ctx, 7, 8, 2, 7, '#3f9a4a');
      [[3, 4], [9, 3], [4, 9], [10, 8], [6, 1]].forEach(function (p) { rect(ctx, p[0], p[1], 4, 3, '#5cc46a'); px(ctx, p[0] + 1, p[1] + 1, '#8de08a'); });
    } else if (id === 'tomato') {
      rect(ctx, 3, 5, 10, 9, '#b02a1a'); rect(ctx, 4, 4, 8, 10, '#e0402a'); rect(ctx, 5, 6, 2, 2, '#ff9a7a');
      rect(ctx, 6, 2, 4, 2, '#3e8a36'); px(ctx, 7, 1, '#3e8a36');
    } else if (id === 'watermelon') {
      rect(ctx, 1, 4, 14, 10, '#1f5a1f'); rect(ctx, 2, 3, 12, 12, '#2f7a2f');
      for (var i = 4; i < 14; i += 3) rect(ctx, i, 3, 1, 12, '#1f5a1f');
      rect(ctx, 3, 5, 2, 2, '#7cc07c');
    } else if (id === 'dates') {
      line(ctx, 8, 1, 8, 5, '#8a5a32');
      [[4, 5], [8, 5], [11, 6], [5, 9], [9, 9], [7, 12]].forEach(function (p) { rect(ctx, p[0], p[1], 3, 4, PAL.date); px(ctx, p[0], p[1], '#e99a4a'); px(ctx, p[0] + 2, p[1] + 3, PAL.dateDark); });
    } else if (id === 'okra') {
      [[4, 3], [8, 2], [11, 4]].forEach(function (p, k) {
        rect(ctx, p[0], p[1] + 2, 3, 10 - k, '#5f9a2f'); rect(ctx, p[0] + 1, p[1] + 2, 1, 9 - k, '#8fd14f'); rect(ctx, p[0], p[1], 3, 2, '#3e7a26');
      });
    } else if (id === 'coin') {
      rect(ctx, 3, 2, 10, 12, '#a87420'); rect(ctx, 2, 3, 12, 10, '#a87420'); rect(ctx, 3, 3, 10, 10, '#f2c040');
      rect(ctx, 5, 5, 6, 6, '#d9a030'); rect(ctx, 7, 6, 2, 4, '#fff0b0');
    } else if (id === 'dateSnack') {
      rect(ctx, 2, 9, 12, 5, '#8a5a32'); rect(ctx, 1, 8, 14, 2, '#b07a3a'); rect(ctx, 3, 13, 10, 1, '#6b4325');   // little bowl
      [[3, 5], [6, 4], [9, 5], [5, 7], [8, 7]].forEach(function (p) { rect(ctx, p[0], p[1], 3, 3, PAL.date); px(ctx, p[0], p[1], '#e99a4a'); px(ctx, p[0] + 2, p[1] + 2, PAL.dateDark); });
    } else if (id === 'coffee') {
      // dallah (coffee pot) and a small finjan cup
      rect(ctx, 3, 5, 6, 8, '#a87420'); rect(ctx, 4, 4, 4, 2, '#c8a040'); rect(ctx, 5, 2, 2, 2, '#a87420'); px(ctx, 5, 1, '#f2c040');
      line(ctx, 9, 7, 12, 4, '#a87420'); rect(ctx, 2, 13, 8, 2, '#8a5a1a'); rect(ctx, 4, 6, 1, 5, '#f2d070');
      rect(ctx, 11, 11, 4, 3, '#f3f0e6'); rect(ctx, 11, 11, 4, 1, '#c8a040'); rect(ctx, 12, 14, 2, 1, '#d5cfbf');
    } else if (OD.CROPS[id]) {
      // any other crop: a round fruit in its colour with a leaf
      var cc = OD.CROPS[id].color || '#e0a030';
      rect(ctx, 3, 5, 10, 9, cc); rect(ctx, 4, 4, 8, 11, cc); rect(ctx, 5, 6, 2, 2, '#ffffff');
      rect(ctx, 7, 2, 2, 3, '#3e8a36'); rect(ctx, 9, 2, 3, 2, '#4f9a40');
    }
  };
  /* make a <canvas> with an icon, shown large and crisp by CSS */
  Art.iconCanvas = function (id, opt) {
    var c = document.createElement('canvas');
    c.width = 16; c.height = 16; c.className = 'icon';
    Art.icon(c.getContext('2d'), id, opt);
    return c;
  };
})(window.OD);
