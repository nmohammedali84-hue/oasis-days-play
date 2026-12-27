/* Oasis Days — v1.2 art pass, drawn in code (original). The world canvas now has twice the
 * pixels (640 x 480 for 320 x 240 world units), so fine detail can use half-pixels:
 * Art.fine(ctx, x, y, colour) paints one 0.5 x 0.5 dot. Every land has its own mood:
 * the Little Farm warm sand, the Souq Village packed earth, the Falaj valley cooler and greener.
 * Also here: rock cliffs, shrubs, the stone well, clay pots, Obaid's forge, the falaj keeper's
 * water house, the water-turn board, broken channels, rockfall, Khalfan and Obaid. */
(function (OD) {
  'use strict';
  var Art = OD.Art, PAL = OD.PAL, rect = Art.rect, px = Art.px, line = Art.line, hash = Art.hash, TS = OD.TILE;
  function fine(ctx, x, y, c, w, h) { ctx.fillStyle = c; ctx.fillRect(x, y, w || 0.5, h || 0.5); }
  Art.fine = fine;
  /* soft oval shadow under things */
  Art.shadow = function (ctx, cx, cy, rx, ry, a) {
    ctx.fillStyle = 'rgba(60,38,18,' + (a || 0.22) + ')';
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(60,38,18,' + ((a || 0.22) * 0.6) + ')';
    ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.65, ry * 0.65, 0, 0, Math.PI * 2); ctx.fill();
  };

  /* ---------- richer ground ---------- */
  var MOODS = {
    farm: { base: '#e9cf96', dark: '#d6b878', light: '#f5e2b4', ripple: '#dcc086', pebble: '#a89580', pebbleLight: '#cbbba5' },
    village: { base: '#d9bd8c', dark: '#c4a574', light: '#e8d0a4', ripple: '#cdb07e', pebble: '#9a8a78', pebbleLight: '#c0b29e' },
    valley: { base: '#cfc99c', dark: '#b7b283', light: '#e0dcb4', ripple: '#c2bd8f', pebble: '#8f8a82', pebbleLight: '#b9b4aa', moss: '#a3b77a' }
  };
  function groundMood() { return MOODS[(OD.Map && OD.Map.mood) || 'farm'] || MOODS.farm; }
  Art.sand = function (ctx, tx, ty) {
    var m = groundMood(), x = tx * TS, y = ty * TS, i;
    rect(ctx, x, y, TS, TS, m.base);
    for (i = 0; i < 10; i++) fine(ctx, x + hash(tx, ty, 10 + i) * TS, y + hash(tx, ty, 30 + i) * TS, i % 3 ? m.dark : m.light, 1, 0.5);
    // wind ripples: soft curved lines of light and shade
    if (hash(tx, ty, 7) < 0.55) {
      var rx = x + 2 + hash(tx, ty, 8) * 6, ry = y + 3 + hash(tx, ty, 9) * 9;
      for (i = 0; i < 7; i++) { var dy = Math.sin(i / 2) * 0.8; fine(ctx, rx + i, ry + dy, m.ripple, 1, 0.5); fine(ctx, rx + i, ry + dy - 0.5, m.light, 1, 0.5); }
    }
    // little pebbles with a highlight
    if (hash(tx, ty, 77) < 0.5) {
      var bx = x + 2 + hash(tx, ty, 78) * 11, by = y + 2 + hash(tx, ty, 79) * 11;
      fine(ctx, bx, by, m.pebble, 1.5, 1); fine(ctx, bx, by, m.pebbleLight, 0.5, 0.5);
    }
    if (m.moss && hash(tx, ty, 90) < 0.4) { var mx = x + hash(tx, ty, 91) * 13, my = y + hash(tx, ty, 92) * 13; fine(ctx, mx, my, m.moss, 2, 1); fine(ctx, mx + 0.5, my - 0.5, '#bfd093', 1, 0.5); }
  };
  Art.villageGround = function (ctx, tx, ty) {
    Art.sand(ctx, tx, ty);
    var x = tx * TS, y = ty * TS;
    if ((tx * 7 + ty * 3) % 5 === 0) { for (var i = 0; i < 5; i++) fine(ctx, x + 3 + i, y + 9 + (i % 2) * 0.5, '#b89a68'); }   // fine cracks in the packed earth
  };
  Art.grass = function (ctx, tx, ty) {
    Art.sand(ctx, tx, ty);
    var x = tx * TS, y = ty * TS, valley = groundMood() === MOODS.valley;
    var cols = valley ? ['#6f9e46', '#8fbe5a', '#5a8a3a', '#a9cf73'] : ['#7fae4a', '#5f8f34', '#9cc85c', '#b6d878'];
    for (var t = 0; t < 4; t++) {   // tufts of fine blades
      var gx = x + 2 + hash(tx, ty, 100 + t) * 11, gy = y + 5 + hash(tx, ty, 120 + t) * 9;
      fine(ctx, gx - 1, gy + 1.5, 'rgba(60,40,20,0.15)', 3, 0.5);
      for (var b = 0; b < 5; b++) {
        var bx = gx + (b - 2) * 0.5, hgt = 1.5 + hash(tx, ty, 140 + t * 5 + b) * 2;
        fine(ctx, bx, gy - hgt + 1.5, cols[b % 4], 0.5, hgt);
      }
    }
  };
  Art.cliff = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS, open = OD.Map.get(tx, ty + 1) !== OD.MapT.CLIFF;
    rect(ctx, x, y, TS, TS, '#8d806f');
    for (var r = 0; r < 4; r++) {    // stone layers with depth
      var yy = y + r * 4, sh = r % 2 ? '#7e7262' : '#9a8d7b';
      rect(ctx, x, yy, TS, 4, sh);
      fine(ctx, x, yy, '#b1a48f', TS, 0.5);
      for (var k = 0; k < 3; k++) fine(ctx, x + hash(tx, ty, 200 + r * 3 + k) * 15, yy + 1 + hash(tx, ty, 220 + k) * 2, '#665a4c', 1.5, 0.5);
    }
    if (open) { rect(ctx, x, y + 12, TS, 4, '#6a5e50'); fine(ctx, x, y + 15.5, 'rgba(40,30,20,0.4)', TS, 0.5); }   // shadowed foot of the cliff
    if (hash(tx, ty, 260) < 0.3) { fine(ctx, x + 4, y + 3, '#7c9a52', 2, 1); fine(ctx, x + 4.5, y + 2.5, '#9cb86a', 1, 0.5); }
  };

  /* ---------- water: a moving light shimmer and soft edges ---------- */
  var baseWater = Art.water;
  Art.water = function (ctx, tx, ty, time) {
    baseWater(ctx, tx, ty, time);
    var x = tx * TS, y = ty * TS;
    for (var k = 0; k < 4; k++) {
      var ph = time * 1.6 + hash(tx, ty, 330 + k) * 6.3;
      var a = (Math.sin(ph) + 1) / 2;
      if (a > 0.6) fine(ctx, x + 3 + hash(tx, ty, 340 + k) * 10, y + 4 + hash(tx, ty, 350 + k) * 8, 'rgba(255,255,255,' + (a - 0.3).toFixed(2) + ')', 1, 0.5);
    }
    var W = OD.Map.wet;
    if (!W(tx, ty - 1) && OD.Map.get(tx, ty - 1) !== OD.MapT.SPRING) fine(ctx, x, y + 3, 'rgba(255,255,255,0.18)', TS, 0.5);
    if (!W(tx, ty + 1)) fine(ctx, x, y + TS - 3.5, 'rgba(20,60,80,0.25)', TS, 0.5);
  };

  /* ---------- date palms: textured trunk and layered fronds ---------- */
  Art.palm = function (ctx, cx, by, trunkH, s, fruit) {
    Art.shadow(ctx, cx + 1, by - 1, 8 * s, 2.2, 0.22);
    var top = by - trunkH;
    for (var yy = 0; yy < trunkH; yy++) {
      var y = by - 1 - yy, w = yy < 2 ? 5 : 4, lx = cx - 2 - (yy < 2 ? 1 : 0);
      rect(ctx, lx, y, w, 1, PAL.trunk);
      fine(ctx, lx + w - 1, y, PAL.trunkDark, 1, 1);
      fine(ctx, lx, y, '#b07a48', 0.5, 1);
      // diamond leaf-base scales
      var off = (yy % 3) * 0.5;
      if (yy % 3 !== 2) { fine(ctx, lx + 0.5 + off, y + 0.5, PAL.trunkDark); fine(ctx, lx + 2 + off, y, '#5a381e'); fine(ctx, lx + 1 + off, y, PAL.trunkLight); }
    }
    var fr = [[-10, 2], [-8, -4], [-4, -8], [1, -9], [6, -6], [10, -1], [-7, 6], [8, 5]];
    function frond(ex, ey, c1, c2, shift) {
      var mx = Math.round(ex * 0.6), my = Math.round(ey * 0.6) - (ey < 2 ? 2 : 0);
      line(ctx, cx, top + shift, cx + mx, top + my + shift, c1);
      line(ctx, cx + mx, top + my + shift, cx + ex, top + ey + 3 + shift, c1);
      line(ctx, cx + mx, top + my + 1 + shift, cx + ex, top + ey + 4 + shift, c2);
      // leaflets along the frond
      for (var q = 1; q < 5; q++) {
        var fx = cx + mx * q / 4 + (ex - mx) * 0, fy = top + my * q / 4 + shift;
        fine(ctx, fx, fy + 1, c2, 0.5, 1); fine(ctx, fx + (ex > 0 ? 0.5 : -0.5), fy - 0.5, c1, 0.5, 1);
      }
    }
    // back layer (darker), then front layer (lighter)
    fr.forEach(function (f, i) { if (i % 2) frond(Math.round(f[0] * s * 1.05), Math.round(f[1] * s * 1.05), PAL.frondDark, '#2b5a1c', 1); });
    fr.forEach(function (f, i) { if (!(i % 2)) frond(Math.round(f[0] * s), Math.round(f[1] * s), i % 4 ? PAL.frond : PAL.frondLight, PAL.frondDark, 0); });
    fr.forEach(function (f, i) { if (!(i % 2)) fine(ctx, cx + Math.round(f[0] * s * 0.4), top + Math.round(f[1] * s * 0.4) - 0.5, '#9ccf5a', 1, 0.5); });
    rect(ctx, cx - 1, top - 1, 3, 3, PAL.trunkDark);
    if (fruit) {
      [[-4, 2], [2, 2]].forEach(function (o) {
        var fx = cx + o[0], fy = top + o[1];
        rect(ctx, fx, fy, 3, 3, PAL.date); px(ctx, fx + 1, fy + 3, PAL.date);
        px(ctx, fx, fy, PAL.dateDark); px(ctx, fx + 2, fy + 2, PAL.dateDark);
        fine(ctx, fx + 0.5, fy + 0.5, '#f0b060'); fine(ctx, fx + 2, fy + 1, '#f0b060');
      });
    }
  };

  /* ---------- small decorations ---------- */
  Art.shrub = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS, valley = groundMood() === MOODS.valley;
    Art.shadow(ctx, x + 8, y + 13, 6, 1.6, 0.2);
    var c = valley ? ['#4f7f36', '#6a9a46', '#8cb85e'] : ['#6b7f3a', '#86994a', '#a6b866'];
    [[3, 6, 10, 7], [5, 3, 7, 5], [2, 8, 5, 4], [9, 7, 5, 5]].forEach(function (b, i) { rect(ctx, x + b[0], y + b[1], b[2], b[3], c[i % 2]); });
    for (var i = 0; i < 9; i++) fine(ctx, x + 3 + hash(tx, ty, 400 + i) * 10, y + 4 + hash(tx, ty, 410 + i) * 7, c[2], 1, 0.5);
    if (hash(tx, ty, 420) < 0.5) { fine(ctx, x + 6, y + 5, '#f2e070'); fine(ctx, x + 10, y + 8, '#f2e070'); }   // tiny desert flowers
  };
  Art.well = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS;
    Art.shadow(ctx, x + 8, y + 14, 7, 2, 0.25);
    rect(ctx, x + 2, y + 7, 12, 7, '#8f8476'); rect(ctx, x + 3, y + 6, 10, 2, '#b1a48f');
    for (var i = 0; i < 4; i++) fine(ctx, x + 2.5 + i * 3, y + 9, '#6e6458', 0.5, 4);   // stone joints
    rect(ctx, x + 4, y + 7, 8, 2, '#1d3f52'); fine(ctx, x + 5, y + 7.5, '#5fa8c8', 2, 0.5);
    rect(ctx, x + 3, y + 1, 1, 6, '#6e4527'); rect(ctx, x + 12, y + 1, 1, 6, '#6e4527'); rect(ctx, x + 3, y + 1, 10, 1, '#8a5a32');
    line(ctx, x + 8, y + 2, x + 8, y + 5, '#c8b48a'); rect(ctx, x + 7, y + 5, 3, 2, '#8a5a32');   // rope and bucket
  };
  Art.pots = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS;
    Art.shadow(ctx, x + 8, y + 14, 7, 1.8, 0.22);
    [[2, 6, 6, 8], [8, 4, 6, 10], [12, 9, 3, 5]].forEach(function (p) {
      rect(ctx, x + p[0], y + p[1] + 1, p[2], p[3] - 1, '#b8693a'); rect(ctx, x + p[0] + 1, y + p[1], p[2] - 2, 1, '#8e4f2a');
      fine(ctx, x + p[0] + 0.5, y + p[1] + 2, '#d98a52', 0.5, p[3] - 3); fine(ctx, x + p[0], y + p[1] + p[3] - 2, '#8e4f2a', p[2], 0.5);
      fine(ctx, x + p[0], y + p[1] + 3, '#e6d6b0', p[2], 0.5);   // painted band
    });
  };
  Art.turnBoard = function (ctx, tx, ty, t) {
    var x = tx * TS, y = ty * TS;
    Art.shadow(ctx, x + 8, y + 15, 6, 1.4, 0.2);
    rect(ctx, x + 2, y + 9, 2, 7, '#6e4527'); rect(ctx, x + 12, y + 9, 2, 7, '#6e4527');
    rect(ctx, x + 1, y + 1, 14, 10, '#7a4f2a'); rect(ctx, x + 2, y + 2, 12, 8, '#e6d6b0');
    var now = OD.Game.state ? OD.Falaj.turnAt(OD.Game.state.minute) : null;
    ['A', 'B', 'C', 'D'].forEach(function (p, i) {
      var yy = y + 2.5 + i * 2;
      fine(ctx, x + 3, yy, now === p ? '#3a9cc2' : '#8a6a44', 1.5, 1);
      fine(ctx, x + 5.5, yy + 0.25, '#5a3e2d', 6 + (i % 2), 0.5);
      if (now === p && Math.sin(t * 6) > 0) fine(ctx, x + 12.5, yy, '#3a9cc2', 1, 1);
    });
  };

  /* ---------- buildings ---------- */
  Art.forge = function (ctx, x, y, t) {
    Art.shadow(ctx, x + 16, y + 15, 15, 2, 0.25);
    rect(ctx, x + 1, y + 3, 14, 12, '#a07a50'); rect(ctx, x + 1, y + 3, 14, 1, '#c49a64');   // brick hearth
    for (var r = 0; r < 3; r++) fine(ctx, x + 1, y + 6 + r * 3, '#7e5c38', 14, 0.5);
    rect(ctx, x + 4, y + 8, 8, 6, '#2b1d14');
    var glow = 0.6 + 0.4 * Math.sin(t * 7);
    rect(ctx, x + 5, y + 10, 6, 4, 'rgba(255,' + Math.round(120 + 60 * glow) + ',40,0.95)');
    fine(ctx, x + 6, y + 10.5, '#fff0a0', 3, 0.5);
    rect(ctx, x + 6, y - 3, 4, 6, '#8a7d6e'); if (Math.sin(t * 3) > 0) { fine(ctx, x + 7.5, y - 5, 'rgba(200,200,200,0.6)', 1, 1); }   // chimney and smoke
    // anvil
    rect(ctx, x + 19, y + 8, 9, 3, '#4a4f56'); rect(ctx, x + 21, y + 11, 5, 3, '#3a3f46'); rect(ctx, x + 18, y + 8, 2, 1, '#4a4f56');
    fine(ctx, x + 20, y + 8, '#8a929a', 7, 0.5);
    // tools on a rack
    line(ctx, x + 29, y + 2, x + 29, y + 14, '#6e4527'); rect(ctx, x + 27, y + 2, 4, 2, '#9aa2a8');
  };
  Art.keeperHouse = function (ctx, x, y, t) {
    Art.shadow(ctx, x + 24, y + 30, 23, 3, 0.25);
    rect(ctx, x + 2, y + 8, 44, 22, '#cfa774');
    for (var r = 0; r < 5; r++) { fine(ctx, x + 2, y + 12 + r * 4, '#b48b5a', 44, 0.5); for (var c = (r % 2) * 4; c < 44; c += 8) fine(ctx, x + 2 + c, y + 8 + r * 4, '#b48b5a', 0.5, 4); }
    rect(ctx, x, y + 6, 48, 3, '#a8804e'); rect(ctx, x, y + 6, 48, 1, '#e0bd88');
    for (var b = 2; b < 48; b += 6) rect(ctx, x + b, y + 4, 2, 3, '#6b4325');   // roof beams
    // arched doorway with a wooden door
    rect(ctx, x + 18, y + 17, 12, 13, '#6e4527');
    ctx.fillStyle = '#6e4527'; ctx.beginPath(); ctx.arc(x + 24, y + 17, 6, Math.PI, 0); ctx.fill();
    rect(ctx, x + 19, y + 17, 10, 13, '#8a5a32');
    ctx.fillStyle = '#8a5a32'; ctx.beginPath(); ctx.arc(x + 24, y + 17, 5, Math.PI, 0); ctx.fill();
    fine(ctx, x + 24, y + 13, '#6e4527', 0.5, 17); fine(ctx, x + 26.5, y + 23, '#f2c040', 1, 1);
    // arched windows with water jars
    [7, 37].forEach(function (wx) {
      rect(ctx, x + wx, y + 15, 5, 6, '#3b2a1e');
      ctx.fillStyle = '#3b2a1e'; ctx.beginPath(); ctx.arc(x + wx + 2.5, y + 15, 2.5, Math.PI, 0); ctx.fill();
      fine(ctx, x + wx + 1, y + 18, '#2a8c8a', 3, 2);
    });
    // a little water channel running past the door
    rect(ctx, x + 2, y + 30, 44, 2, PAL.stone); fine(ctx, x + 3, y + 30.5, PAL.water, 42, 1);
    if (Math.sin(t * 4) > 0) fine(ctx, x + 10 + (t * 8) % 30, y + 30.5, '#cdeef8', 1.5, 0.5);
  };

  /* ---------- the falaj: broken sections, rockfall, turn water in plots ---------- */
  Art.broken = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS;
    rect(ctx, x, y, TS, TS, PAL.stone);
    var vert = OD.Map.channel(tx, ty - 1) || OD.Map.channel(tx, ty + 1);
    vert = vert && !(OD.Map.channel(tx - 1, ty) || OD.Map.channel(tx + 1, ty));
    if (vert) rect(ctx, x + 3, y, TS - 6, TS, '#b89e74'); else rect(ctx, x, y + 3, TS, TS - 6, '#b89e74');
    for (var i = 0; i < 4; i++) { var rx = x + 2 + hash(tx, ty, 600 + i) * 11, ry = y + 4 + hash(tx, ty, 610 + i) * 7; rect(ctx, rx, ry, 3, 2, i % 2 ? PAL.rockDark : PAL.rock); fine(ctx, rx, ry, PAL.rockLight, 1, 0.5); }
    line(ctx, x + 2, y + 2, x + 6, y + 6, '#6e6050'); line(ctx, x + 10, y + 12, x + 14, y + 9, '#6e6050');   // cracks
    if (Math.floor(OD.Game.time * 1.5) % 2) { fine(ctx, x + 13, y + 2, '#ffd25a', 1.5, 1.5); }               // a little sign of work to do
  };
  Art.rockfall = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS;
    [[-6, 4, 9, 8], [5, 2, 10, 10], [1, 8, 9, 7], [-2, -2, 7, 6], [9, -1, 7, 6]].forEach(function (r, i) {
      rect(ctx, x + r[0], y + r[1], r[2], r[3], i % 2 ? '#7c726a' : '#9a8f84');
      fine(ctx, x + r[0] + 1, y + r[1], '#bdb3a6', r[2] - 2, 0.5);
      fine(ctx, x + r[0], y + r[1] + r[3] - 0.5, '#5e564f', r[2], 0.5);
    });
  };
  /* animated water spreading through a plot during its turn */
  Art.turnWater = function (ctx, tx, ty, t) {
    var x = tx * TS, y = ty * TS;
    ctx.fillStyle = 'rgba(58,156,194,0.28)'; ctx.fillRect(x + 1, y + 1, TS - 2, TS - 2);
    for (var k = 0; k < 3; k++) { var ph = (t * 0.8 + hash(tx, ty, 700 + k)) % 1; fine(ctx, x + 2 + ph * 11, y + 3 + k * 4, 'rgba(200,240,255,0.8)', 1.5, 0.5); }
  };
  Art.stonePile = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS;
    Art.shadow(ctx, x + 8, y + 13, 6, 1.5, 0.2);
    [[3, 9, 5, 4], [7, 8, 6, 5], [5, 5, 5, 4]].forEach(function (r, i) { rect(ctx, x + r[0], y + r[1], r[2], r[3], i % 2 ? '#8a8078' : '#a49a8e'); fine(ctx, x + r[0] + 1, y + r[1], '#cfc5b8', r[2] - 2, 0.5); });
  };
  Art.woodPile = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS;
    Art.shadow(ctx, x + 8, y + 13, 7, 1.5, 0.2);
    rect(ctx, x + 1, y + 9, 14, 3, '#8a5a32'); rect(ctx, x + 2, y + 6, 12, 3, '#a5713f');
    for (var i = 2; i < 14; i += 3) fine(ctx, x + i, y + 6, '#6b4325', 0.5, 6);
    rect(ctx, x + 14, y + 9, 2, 3, '#d9b07a'); rect(ctx, x + 13, y + 6, 2, 3, '#d9b07a');   // cut ends
  };

  /* ---------- the new people (world sprites and portraits) ---------- */
  Art.khalfan = function (ctx, x, y, t) {
    var l = Math.round(x) - 8, tp = Math.round(y) - 16;
    Art.shadow(ctx, l + 8, tp + 15, 6, 1.6, 0.25);
    rect(ctx, l + 3, tp + 7, 10, 8, PAL.outline); rect(ctx, l + 4, tp + 8, 8, 6, '#d8d0bc');   // grey-white robe
    rect(ctx, l + 3, tp, 10, 8, PAL.outline); rect(ctx, l + 4, tp + 1, 8, 7, '#e8e2d0');
    rect(ctx, l + 4, tp + 2, 8, 1, '#7a5528');                                                 // brown agal
    rect(ctx, l + 5, tp + 3, 6, 4, '#b07a50'); px(ctx, l + 6, tp + 4, PAL.eye); px(ctx, l + 9, tp + 4, PAL.eye);
    rect(ctx, l + 5, tp + 6, 6, 2, '#f0ece2');                                                 // long white beard
    line(ctx, l + 13, tp + 4, l + 13, tp + 15, '#8a5a32');                                     // walking stick
    rect(ctx, l + 5, tp + 14, 2, 2, PAL.sandal); rect(ctx, l + 9, tp + 14, 2, 2, PAL.sandal);
  };
  Art.obaid = function (ctx, x, y, t) {
    var l = Math.round(x) - 8, tp = Math.round(y) - 16, b = Math.sin(t * 5) > 0.8 ? 1 : 0;
    Art.shadow(ctx, l + 8, tp + 15, 6, 1.6, 0.25);
    rect(ctx, l + 3, tp + 7, 10, 8, PAL.outline); rect(ctx, l + 4, tp + 8, 8, 6, '#c8b89a');
    rect(ctx, l + 5, tp + 8, 6, 6, '#6e4527');                                                 // leather apron
    rect(ctx, l + 3, tp, 10, 8, PAL.outline); rect(ctx, l + 4, tp + 1, 8, 3, '#3b3b44');       // dark cap
    rect(ctx, l + 5, tp + 3, 6, 4, '#a8714a'); px(ctx, l + 6, tp + 4, PAL.eye); px(ctx, l + 9, tp + 4, PAL.eye);
    rect(ctx, l + 6, tp + 6, 4, 1, '#3a2a1e');
    rect(ctx, l + 12, tp + 6 - b, 2, 5, '#6e4527'); rect(ctx, l + 11, tp + 5 - b, 4, 2, '#5a5f66');   // hammer
    rect(ctx, l + 5, tp + 14, 2, 2, PAL.sandal); rect(ctx, l + 9, tp + 14, 2, 2, PAL.sandal);
  };
  var basePortrait = Art.portrait;
  Art.portrait = function (ctx, who) {
    if (who !== 'khalfan' && who !== 'obaid') return basePortrait(ctx, who);
    ctx.clearRect(0, 0, 24, 24);
    if (who === 'khalfan') {
      rect(ctx, 0, 0, 24, 24, '#cfe0c2');
      rect(ctx, 4, 18, 16, 6, '#d8d0bc');
      rect(ctx, 4, 3, 16, 17, '#e8e2d0'); rect(ctx, 4, 6, 16, 2, '#7a5528');
      rect(ctx, 7, 8, 10, 9, '#b07a50'); rect(ctx, 8, 10, 3, 1, '#f0ece2'); rect(ctx, 13, 10, 3, 1, '#f0ece2');
      px(ctx, 9, 11, PAL.eye); px(ctx, 14, 11, PAL.eye);
      px(ctx, 8, 13, '#8e5a38'); px(ctx, 15, 13, '#8e5a38'); px(ctx, 9, 9, '#8e5a38'); px(ctx, 14, 9, '#8e5a38');   // wrinkles
      rect(ctx, 7, 14, 10, 7, '#f0ece2'); rect(ctx, 9, 21, 6, 2, '#f0ece2');                                         // long beard
      rect(ctx, 10, 14, 4, 1, '#a07050');
      rect(ctx, 20, 6, 1, 18, '#8a5a32');                                                                            // stick
    } else {
      rect(ctx, 0, 0, 24, 24, '#e8d2b8');
      rect(ctx, 3, 18, 18, 6, '#c8b89a'); rect(ctx, 7, 18, 10, 6, '#6e4527');
      rect(ctx, 6, 3, 12, 6, '#3b3b44'); rect(ctx, 6, 7, 12, 1, '#55555f');
      rect(ctx, 7, 8, 10, 10, '#a8714a');
      rect(ctx, 8, 10, 3, 1, '#2a1a10'); rect(ctx, 13, 10, 3, 1, '#2a1a10');
      px(ctx, 9, 11, PAL.eye); px(ctx, 14, 11, PAL.eye);
      rect(ctx, 8, 14, 8, 2, '#3a2a1e'); rect(ctx, 10, 15, 4, 1, '#b07a5a');
      px(ctx, 16, 12, '#ffd25a');                                                                                    // a spark
    }
    rect(ctx, 0, 0, 24, 1, 'rgba(0,0,0,0.15)');
  };
  /* icons for palm wood and the bag tool */
  var baseIcon = Art.icon;
  Art.icon = function (ctx, id, opt) {
    if (id === 'wood') {
      ctx.clearRect(0, 0, 16, 16);
      rect(ctx, 1, 8, 14, 4, '#8a5a32'); rect(ctx, 2, 4, 12, 4, '#a5713f');
      rect(ctx, 13, 8, 2, 4, '#d9b07a'); rect(ctx, 12, 4, 2, 4, '#d9b07a');
      for (var i = 3; i < 12; i += 3) rect(ctx, i, 4, 1, 8, '#6b4325');
      return;
    }
    if (id === 'bagTool') {
      ctx.clearRect(0, 0, 16, 16);
      var s = OD.Game.state, lv = s && s.tools ? s.tools.bag : 0;
      rect(ctx, 3, 5, 10, 10, '#6e4527'); rect(ctx, 4, 5, 8, 9, lv ? '#a8322a' : '#d8c49a');
      if (lv) { for (var k = 4; k < 12; k += 2) { rect(ctx, k, 8, 1, 1, '#e6d6b0'); rect(ctx, k + 1, 10, 1, 1, '#2b1d14'); } }
      rect(ctx, 5, 2, 6, 3, '#6e4527'); rect(ctx, 6, 3, 4, 1, '#d8c49a');
      return;
    }
    if (id === 'stone') {
      ctx.clearRect(0, 0, 16, 16);
      rect(ctx, 2, 8, 6, 5, '#8a8078'); rect(ctx, 7, 6, 7, 7, '#a49a8e'); rect(ctx, 8, 6, 4, 1, '#cfc5b8');
      return;
    }
    return baseIcon(ctx, id, opt);
  };
})(window.OD);
