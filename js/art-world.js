/* Oasis Days — art for version 1.1: the Oasis Path and Souq Village, the storehouse,
 * camel shelter and trough, the camel herself, field problems (rocks, weeds, sand,
 * ditches, wilting) and weather icons. Drawn in code with rectangles, like art.js. */
(function (OD) {
  'use strict';
  var Art = OD.Art, PAL = OD.PAL, rect = Art.rect, px = Art.px, line = Art.line, hash = Art.hash, TS = OD.TILE;

  /* ---------- ground for the new places ---------- */
  Art.villageGround = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS;
    rect(ctx, x, y, TS, TS, '#d9bd8c');
    for (var i = 0; i < 6; i++) px(ctx, x + Math.floor(hash(tx, ty, 700 + i) * TS), y + Math.floor(hash(tx, ty, 720 + i) * TS), i % 2 ? '#c6a774' : '#e6cfa2');
    if ((tx + ty) % 5 === 0) rect(ctx, x + 3, y + 9, 5, 1, '#c6a774');
  };
  Art.dune = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS;
    rect(ctx, x, y, TS, TS, '#e2c07e');
    var h = 4 + Math.floor(hash(tx, ty, 730) * 6);
    rect(ctx, x, y + TS - h - 3, TS, 3, '#f2d79c');
    rect(ctx, x, y + TS - h, TS, h, '#cfa767');
    for (var i = 0; i < 3; i++) px(ctx, x + Math.floor(hash(tx, ty, 740 + i) * TS), y + 2 + Math.floor(hash(tx, ty, 750 + i) * 6), '#cfa767');
  };
  Art.wall = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS;
    rect(ctx, x, y, TS, TS, '#c49a64');
    for (var r = 0; r < 4; r++) {
      var off = r % 2 ? 4 : 0;
      rect(ctx, x, y + r * 4 + 3, TS, 1, '#a07a48');
      for (var c = off; c < TS; c += 8) rect(ctx, x + c, y + r * 4, 1, 4, '#a07a48');
    }
    rect(ctx, x, y, TS, 2, '#dcb880');
  };

  /* ---------- the mother spring (3 x 3) ---------- */
  Art.spring = function (ctx, sp, t, low) {
    var x = sp.x * TS, y = sp.y * TS, w = sp.w * TS, h = sp.h * TS;
    rect(ctx, x, y, w, h, PAL.stone);
    rect(ctx, x + 2, y + 2, w - 4, h - 4, PAL.stoneDark);
    rect(ctx, x + 4, y + 4, w - 4, h - 8, '#2f86ad');
    rect(ctx, x + 5, y + 5, w - 6, h - 10, PAL.water);
    // the channel leaves on the right side
    rect(ctx, x + w - 4, y + TS + 3, 4, TS - 6, PAL.water);
    // bubbling spring head
    var cx = x + w / 2, cy = y + h / 2;
    for (var i = 0; i < 4; i++) {
      var r = (t * 8 + i * 4) % 14;
      ctx.globalAlpha = Math.max(0, 1 - r / 14);
      rect(ctx, Math.round(cx - r), Math.round(cy), 1, 1, '#d8f4fc'); rect(ctx, Math.round(cx + r), Math.round(cy), 1, 1, '#d8f4fc');
      rect(ctx, Math.round(cx), Math.round(cy - r * 0.6), 1, 1, '#d8f4fc'); rect(ctx, Math.round(cx), Math.round(cy + r * 0.6), 1, 1, '#d8f4fc');
    }
    ctx.globalAlpha = 1;
    rect(ctx, cx - 1, cy - 1, 3, 3, '#ffffff');
    // stones around
    [[2, 0], [20, 1], [36, 2], [0, 22], [42, 30], [8, 44], [28, 45]].forEach(function (s) { rect(ctx, x + s[0], y + s[1], 4, 3, PAL.rock); px(ctx, x + s[0], y + s[1], PAL.rockLight); });
  };

  /* ---------- storehouse (2 x 2): mud-brick hut with a palm-beam roof ---------- */
  Art.storehouse = function (ctx, x, y) {
    rect(ctx, x + 1, y + 29, 30, 3, 'rgba(70,45,20,0.25)');
    rect(ctx, x + 2, y + 8, 28, 22, '#c49a64');
    for (var r = 0; r < 5; r++) rect(ctx, x + 2, y + 11 + r * 4, 28, 1, '#a88452');
    rect(ctx, x, y + 5, 32, 4, '#8a5a32');
    for (var b = 2; b < 32; b += 5) rect(ctx, x + b, y + 3, 2, 3, '#6b4325');
    rect(ctx, x, y + 5, 32, 1, '#a5713f');
    rect(ctx, x + 11, y + 16, 10, 14, '#6e4527');
    rect(ctx, x + 12, y + 17, 8, 13, '#8a5a32');
    rect(ctx, x + 15, y + 17, 1, 13, '#6e4527');
    px(ctx, x + 18, y + 23, '#f2c040');
    rect(ctx, x + 4, y + 22, 5, 6, '#b07a3a'); rect(ctx, x + 4, y + 21, 5, 1, '#d09a52');   // basket
    rect(ctx, x + 24, y + 23, 5, 5, '#9a6436'); rect(ctx, x + 24, y + 22, 5, 1, '#c08450');  // crate
  };

  /* ---------- camel shelter (3 x 2): posts and a palm-frond roof ---------- */
  Art.shelter = function (ctx, x, y) {
    rect(ctx, x + 2, y + 20, 44, 12, '#e3c98e');
    for (var i = 0; i < 9; i++) rect(ctx, x + 4 + Math.floor(hash(i, 1, 760) * 40), y + 22 + Math.floor(hash(i, 2, 760) * 9), 3, 1, '#d4b062');   // straw
    [3, 22, 43].forEach(function (p) { rect(ctx, x + p, y + 6, 2, 26, '#6e4527'); });
    rect(ctx, x, y + 2, 48, 7, '#c79a5a');
    for (var f = 0; f < 48; f += 2) rect(ctx, x + f, y + 3, 1, 6, '#a87b40');
    rect(ctx, x, y + 2, 48, 1, '#e0b878'); rect(ctx, x, y + 9, 48, 1, '#7a5528');
    rect(ctx, x + 30, y + 14, 8, 5, '#b8935c'); rect(ctx, x + 30, y + 13, 8, 1, '#d4b062');   // hay bale
  };

  /* ---------- water trough with its water level ---------- */
  Art.trough = function (ctx, tx, ty, level, max) {
    var x = tx * TS, y = ty * TS;
    rect(ctx, x + 1, y + 13, 14, 2, 'rgba(70,45,20,0.25)');
    rect(ctx, x + 1, y + 5, 14, 9, PAL.stoneDark);
    rect(ctx, x + 2, y + 6, 12, 6, '#5a4a38');
    var f = max ? level / max : 0;
    if (f > 0) { var hgt = Math.max(1, Math.round(6 * f)); rect(ctx, x + 2, y + 12 - hgt, 12, hgt, PAL.water); rect(ctx, x + 3, y + 12 - hgt, 4, 1, PAL.waterLight); }
    rect(ctx, x + 1, y + 5, 14, 1, PAL.stoneLight);
  };
  Art.manure = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS;
    rect(ctx, x + 3, y + 10, 10, 4, '#5e3f24'); rect(ctx, x + 5, y + 8, 6, 3, '#6e4a2c'); rect(ctx, x + 7, y + 7, 2, 1, '#7d5a38');
    px(ctx, x + 6, y + 9, '#8a6a44');
    if (Math.floor(OD.Game.time * 2) % 2) { px(ctx, x + 6, y + 4, '#9a9a8a'); px(ctx, x + 9, y + 3, '#9a9a8a'); }
  };

  /* ---------- signposts ---------- */
  Art.sign = function (ctx, tx, ty, label) {
    var x = tx * TS, y = ty * TS;
    rect(ctx, x + 7, y + 6, 2, 10, '#6e4527');
    rect(ctx, x + 1, y + 2, 14, 7, '#7a4f2a'); rect(ctx, x + 2, y + 3, 12, 5, '#b9854f');
    var east = /Path|Village/.test(label) && tx > 10, west = tx < 10;
    if (east || label === 'signPath' && tx > 10) { rect(ctx, x + 4, y + 5, 6, 1, '#3b2a1e'); px(ctx, x + 9, y + 4, '#3b2a1e'); px(ctx, x + 9, y + 6, '#3b2a1e'); }
    else if (west) { rect(ctx, x + 6, y + 5, 6, 1, '#3b2a1e'); px(ctx, x + 6, y + 4, '#3b2a1e'); px(ctx, x + 6, y + 6, '#3b2a1e'); }
  };

  /* ---------- Souq Village buildings ---------- */
  Art.house = function (ctx, x, y) {
    rect(ctx, x + 1, y + 29, 46, 3, 'rgba(70,45,20,0.25)');
    rect(ctx, x + 2, y + 10, 44, 20, '#d4ab74');
    rect(ctx, x + 2, y + 10, 44, 2, '#e6c590');
    for (var r = 0; r < 4; r++) rect(ctx, x + 2, y + 15 + r * 4, 44, 1, '#b88e58');
    // barjeel (wind tower)
    rect(ctx, x + 30, y - 6, 12, 17, '#d4ab74');
    rect(ctx, x + 32, y - 4, 2, 10, '#5a3e2d'); rect(ctx, x + 36, y - 4, 2, 10, '#5a3e2d');
    rect(ctx, x + 29, y - 7, 14, 2, '#b88e58');
    // door and window
    rect(ctx, x + 10, y + 18, 9, 12, '#5e3f24'); rect(ctx, x + 11, y + 19, 7, 11, '#8a5a32'); px(ctx, x + 16, y + 24, '#f2c040');
    rect(ctx, x + 24, y + 18, 6, 5, '#5e3f24'); rect(ctx, x + 25, y + 19, 4, 3, '#2a8c8a');
    rect(ctx, x + 2, y + 9, 44, 1, '#a07a48');
  };
  Art.teaStand = function (ctx, x, y, t) {
    rect(ctx, x + 1, y + 13, 30, 3, 'rgba(70,45,20,0.25)');
    rect(ctx, x + 2, y + 7, 28, 7, '#9a6436'); rect(ctx, x + 2, y + 7, 28, 1, '#c08450');
    rect(ctx, x + 3, y + 14, 2, 2, '#6e4527'); rect(ctx, x + 27, y + 14, 2, 2, '#6e4527');
    // teapot and glasses
    rect(ctx, x + 6, y + 2, 6, 5, '#c8c8c0'); rect(ctx, x + 12, y + 3, 3, 1, '#c8c8c0'); rect(ctx, x + 8, y + 1, 2, 1, '#9a9a90');
    [17, 21, 25].forEach(function (g) { rect(ctx, x + g, y + 3, 3, 4, '#f3f0e6'); rect(ctx, x + g, y + 4, 3, 3, '#8fd14f'); });
    if (Math.sin(t * 3) > 0) { px(ctx, x + 9, y - 2, '#e8e8e0'); px(ctx, x + 10, y - 4, '#e8e8e0'); }
  };
  Art.rug = function (ctx, rug, present, t) {
    var x = rug.x * TS, y = rug.y * TS, w = rug.w * TS, h = rug.h * TS;
    rect(ctx, x + 2, y + 2, w - 4, h - 4, '#8e2a22');
    rect(ctx, x + 4, y + 4, w - 8, h - 8, '#b8402e');
    for (var i = 6; i < w - 6; i += 6) { rect(ctx, x + i, y + 4, 2, 2, '#e6d6b0'); rect(ctx, x + i + 2, y + h - 6, 2, 2, '#e6d6b0'); }
    rect(ctx, x + w / 2 - 4, y + h / 2 - 3, 8, 6, '#2a8c8a'); rect(ctx, x + w / 2 - 2, y + h / 2 - 1, 4, 2, '#e6d6b0');
    if (present) {
      // bundles of goods and a resting caravan camel
      rect(ctx, x + 4, y + 6, 8, 6, '#7a4f2a'); rect(ctx, x + 4, y + 6, 8, 1, '#a5713f');
      rect(ctx, x + 13, y + 8, 6, 5, '#c8962e');
      Art.camel(ctx, x + w - 10, y + h - 3, 'left', 0, { sit: true, blanket: '#2a8c8a' });
    }
  };

  /* ---------- the camel (side view). x = centre, y = feet. opts: rider, bags, sit, blanket ---------- */
  Art.camel = function (ctx, x, y, facing, frame, opts) {
    opts = opts || {};
    x = Math.round(x); y = Math.round(y);
    var d = facing === 'left' ? -1 : 1;
    function r(dx, dy, w, h, c) { rect(ctx, d > 0 ? x + dx : x - dx - w, y + dy, w, h, c); }
    var body = '#c8964e', dark = '#a87a3a', light = '#ddb070';
    rect(ctx, x - 11, y - 2, 22, 2, 'rgba(60,35,15,0.25)');
    var sit = opts.sit, lift = sit ? 6 : 0;
    if (!sit) {
      var a = frame === 1 ? 1 : 0, b = frame === 3 ? 1 : 0;
      r(-8, -9, 2, 9 - a, dark); r(-5, -9, 2, 9 - b, body); r(5, -9, 2, 9 - b, dark); r(8, -9, 2, 9 - a, body);
      r(-8, -1 - a, 2, 1, '#6b4325'); r(8, -1 - a, 2, 1, '#6b4325');
    } else {
      r(-9, -4, 18, 3, dark);
    }
    r(-10, -15 + lift, 19, 7, body);           // body
    r(-9, -9 + lift, 17, 2, dark);             // belly
    r(-6, -19 + lift, 9, 4, body); r(-5, -20 + lift, 7, 1, light);   // hump
    r(-12, -14 + lift, 2, 5, dark);            // tail
    r(8, -18 + lift, 3, 6, body); r(10, -21 + lift, 3, 5, body);      // neck
    r(11, -23 + lift, 6, 4, body); r(16, -22 + lift, 2, 3, light);    // head and snout
    r(13, -22 + lift, 1, 1, '#2a1a10');        // eye
    r(11, -24 + lift, 2, 1, dark);             // ear
    if (opts.blanket || opts.rider || opts.bags) {
      // woven Sadu-pattern saddle blanket: red (or gold) with white and black triangles
      var bl = opts.blanket || '#a8322a';
      r(-8, -22 + lift, 13, 4, bl); r(-8, -18 + lift, 13, 1, '#e6d6b0');
      for (var sx = -8; sx < 5; sx += 3) { r(sx, -22 + lift, 1, 1, '#e6d6b0'); r(sx + 1, -21 + lift, 1, 1, '#2b1d14'); r(sx, -20 + lift, 1, 1, '#e6d6b0'); }
      r(-9, -17 + lift, 1, 3, '#2b1d14'); r(5, -17 + lift, 1, 3, '#2b1d14');   // tassels
    }
    if (opts.bags) { r(-9, -15 + lift, 5, 6, '#7a4f2a'); r(-9, -15 + lift, 5, 1, '#a5713f'); r(1, -15 + lift, 5, 6, '#7a4f2a'); r(1, -15 + lift, 5, 1, '#a5713f'); }
  };
  /* the farmer sitting on the camel's hump */
  Art.rider = function (ctx, x, y, facing) {
    x = Math.round(x); y = Math.round(y);
    var d = facing === 'left' ? -1 : 1, l = x - 4 - d, t = y - 30;
    rect(ctx, l - 1, t + 6, 10, 7, PAL.outline); rect(ctx, l, t + 7, 8, 5, PAL.robe);
    rect(ctx, l - 1, t - 1, 10, 8, PAL.outline); rect(ctx, l, t, 8, 7, PAL.robe); rect(ctx, l, t + 1, 8, 1, PAL.agal);
    if (d > 0) { rect(ctx, l + 4, t + 2, 4, 4, PAL.skin); px(ctx, l + 6, t + 3, PAL.eye); }
    else { rect(ctx, l, t + 2, 4, 4, PAL.skin); px(ctx, l + 1, t + 3, PAL.eye); }
    rect(ctx, l + (d > 0 ? 7 : -1), t + 8, 2, 2, PAL.skin);   // hands on the reins
  };
  Art.camelPortrait = function (ctx) {
    ctx.clearRect(0, 0, 24, 24);
    rect(ctx, 0, 0, 24, 24, '#f2dcae');
    rect(ctx, 6, 14, 12, 10, '#c8964e');
    rect(ctx, 5, 4, 14, 13, '#c8964e'); rect(ctx, 6, 3, 12, 2, '#ddb070');
    rect(ctx, 3, 3, 3, 4, '#a87a3a'); rect(ctx, 18, 3, 3, 4, '#a87a3a');      // ears
    rect(ctx, 8, 8, 2, 2, '#2a1a10'); rect(ctx, 14, 8, 2, 2, '#2a1a10');     // eyes
    rect(ctx, 7, 7, 4, 1, '#3a2a1e'); rect(ctx, 13, 7, 4, 1, '#3a2a1e');     // long lashes
    rect(ctx, 7, 12, 10, 5, '#ddb070'); px(ctx, 9, 14, '#6b4325'); px(ctx, 14, 14, '#6b4325');
    rect(ctx, 10, 16, 4, 1, '#8a5a32');
    rect(ctx, 6, 18, 12, 3, '#a8322a'); rect(ctx, 6, 19, 12, 1, '#e6d6b0');  // necklace
  };

  /* ---------- field problems ---------- */
  Art.debris = function (ctx, tx, ty, kind) {
    var x = tx * TS, y = ty * TS;
    if (kind === 'rock') {
      rect(ctx, x + 2, y + 7, 7, 6, PAL.rockDark); rect(ctx, x + 3, y + 6, 5, 6, PAL.rock); px(ctx, x + 4, y + 7, PAL.rockLight);
      rect(ctx, x + 9, y + 9, 5, 4, PAL.rockDark); rect(ctx, x + 10, y + 9, 3, 3, PAL.rock);
    } else if (kind === 'weed') {
      Art.weed(ctx, x, y, 1);
      Art.weed(ctx, x + 6, y + 3, 0);
    } else if (kind === 'sand') {
      rect(ctx, x + 1, y + 3, 14, 11, '#ecd29a'); rect(ctx, x + 2, y + 2, 11, 2, '#f5e2b4');
      rect(ctx, x + 3, y + 8, 6, 1, '#d8b979'); rect(ctx, x + 8, y + 11, 5, 1, '#d8b979');
    }
  };
  Art.weed = function (ctx, x, y, big) {
    var c1 = '#6a8f2a', c2 = '#87a83a';
    rect(ctx, x + 4, y + 8, 1, 5, c1); rect(ctx, x + 2, y + 9, 2, 1, c2); rect(ctx, x + 5, y + 8, 2, 1, c2);
    rect(ctx, x + 3, y + 11, 1, 2, c1); rect(ctx, x + 6, y + 10, 1, 3, c1);
    if (big) { rect(ctx, x + 8, y + 9, 1, 4, c1); rect(ctx, x + 9, y + 10, 2, 1, c2); px(ctx, x + 4, y + 7, '#e8d050'); }
  };
  Art.ditch = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS;
    rect(ctx, x + 2, y + 5, 12, 6, '#7d5230'); rect(ctx, x + 3, y + 6, 10, 4, '#5e3f24'); rect(ctx, x + 2, y + 5, 12, 1, '#9a6a3e');
  };
  Art.sandOnSoil = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS;
    rect(ctx, x + 1, y + 2, 14, 12, '#ecd29a'); rect(ctx, x + 2, y + 1, 10, 2, '#f5e2b4'); rect(ctx, x + 4, y + 9, 7, 1, '#d8b979');
  };
  Art.wilt = function (ctx, x, y) {
    ctx.fillStyle = 'rgba(150,100,40,0.45)'; ctx.fillRect(x + 2, y + 1, 12, 13);
    rect(ctx, x + 11, y + 2, 1, 3, '#8a5a32'); rect(ctx, x + 12, y + 4, 2, 1, '#8a5a32');
  };
  Art.thirsty = function (ctx, x, y, t) {
    var b = Math.sin(t * 5) > 0 ? 0 : 1;
    rect(ctx, x + 12, y - 2 + b, 3, 3, '#3a9cc2'); px(ctx, x + 13, y - 3 + b, '#3a9cc2'); px(ctx, x + 12, y - 1 + b, '#9adcf0');
  };

  /* ---------- weather icons (16 x 16) ---------- */
  Art.weatherIcon = function (ctx, type) {
    ctx.clearRect(0, 0, 16, 16);
    function sun(cx, cy, c, ray) {
      rect(ctx, cx - 3, cy - 2, 6, 4, c); rect(ctx, cx - 2, cy - 3, 4, 6, c);
      [[0, -6], [0, 5], [-6, 0], [5, 0], [-5, -5], [4, -5], [-5, 4], [4, 4]].forEach(function (p) { rect(ctx, cx + p[0], cy + p[1], 1, 1, ray); });
    }
    function cloud(cx, cy, c) { rect(ctx, cx - 6, cy - 1, 12, 4, c); rect(ctx, cx - 4, cy - 3, 6, 3, c); rect(ctx, cx, cy - 4, 4, 4, c); }
    if (type === 'sunny') sun(8, 8, '#f2c040', '#f2a020');
    else if (type === 'hot') { sun(8, 6, '#f07a30', '#e04020'); for (var i = 0; i < 3; i++) { px(ctx, 4 + i * 4, 13, '#e04020'); px(ctx, 5 + i * 4, 14, '#e04020'); px(ctx, 6 + i * 4, 13, '#e04020'); } }
    else if (type === 'lightRain') { cloud(8, 6, '#e8eef2'); [[4, 11], [8, 13], [12, 11]].forEach(function (p) { rect(ctx, p[0], p[1], 1, 2, '#3a9cc2'); }); }
    else if (type === 'heavyRain') { cloud(8, 5, '#7a8590'); for (var j = 0; j < 6; j++) rect(ctx, 3 + j * 2, 10 + (j % 2) * 2, 1, 3, '#2f86ad'); }
    else if (type === 'drought') { sun(11, 4, '#f2c040', '#f2a020'); rect(ctx, 1, 10, 14, 5, '#b8854a'); line(ctx, 3, 10, 6, 14, '#6e4527'); line(ctx, 9, 10, 8, 14, '#6e4527'); line(ctx, 12, 11, 14, 13, '#6e4527'); }
    else if (type === 'sandstorm') { [3, 7, 11].forEach(function (yy, k) { line(ctx, 1 + k, yy, 14 - k, yy - 1, '#c8964e'); line(ctx, 3 + k, yy + 2, 12, yy + 2, '#e2c07e'); }); px(ctx, 13, 4, '#8a5a32'); px(ctx, 2, 9, '#8a5a32'); }
  };
  /* ---------- farm helpers: feed trough, task board, tool box ---------- */
  Art.feeder = function (ctx, tx, ty, full) {
    var x = tx * TS, y = ty * TS;
    rect(ctx, x + 1, y + 13, 14, 2, 'rgba(70,45,20,0.25)');
    rect(ctx, x + 1, y + 6, 14, 8, '#6e4527'); rect(ctx, x + 2, y + 7, 12, 5, '#4a2e1a');
    if (full) { rect(ctx, x + 2, y + 6, 12, 3, '#9ccf5a'); px(ctx, x + 4, y + 5, '#b8e070'); px(ctx, x + 9, y + 5, '#b8e070'); }
    rect(ctx, x + 1, y + 6, 14, 1, '#8a5a32');
  };
  Art.board = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS;
    rect(ctx, x + 2, y + 9, 2, 7, '#6e4527'); rect(ctx, x + 12, y + 9, 2, 7, '#6e4527');
    rect(ctx, x + 1, y + 1, 14, 10, '#7a4f2a'); rect(ctx, x + 2, y + 2, 12, 8, '#e6d6b0');
    rect(ctx, x + 3, y + 3, 1, 1, '#2a7a3a'); rect(ctx, x + 5, y + 3, 7, 1, '#5a3e2d');
    rect(ctx, x + 3, y + 5, 1, 1, '#2a7a3a'); rect(ctx, x + 5, y + 5, 6, 1, '#5a3e2d');
    rect(ctx, x + 3, y + 7, 1, 1, '#b0402c'); rect(ctx, x + 5, y + 7, 7, 1, '#5a3e2d');
  };
  Art.toolbox = function (ctx, tx, ty) {
    var x = tx * TS, y = ty * TS;
    rect(ctx, x + 1, y + 13, 14, 2, 'rgba(70,45,20,0.25)');
    rect(ctx, x + 1, y + 6, 14, 8, '#8a5a32'); rect(ctx, x + 1, y + 6, 14, 2, '#a5713f');
    rect(ctx, x + 6, y + 9, 4, 2, '#f2c040');
    line(ctx, x + 3, y + 6, x + 6, y + 0, '#6b4325'); rect(ctx, x + 5, y, 4, 2, '#9aa2a8');   // hoe handle sticking out
  };
  /* things to pick up on the Oasis Path */
  Art.pickup = function (ctx, tx, ty, kind, t) {
    var x = tx * TS, y = ty * TS, b = Math.sin(t * 4 + tx) > 0.6 ? 1 : 0;
    if (kind === 'dates') { [[5, 10], [8, 11], [10, 9]].forEach(function (p) { rect(ctx, x + p[0], y + p[1], 3, 3, PAL.date); px(ctx, x + p[0], y + p[1], '#e99a4a'); }); }
    else { rect(ctx, x + 5, y + 9, 6, 5, '#d8c49a'); rect(ctx, x + 6, y + 8, 4, 1, '#8a6a44'); px(ctx, x + 7, y + 11, '#7cc04a'); }
    if (b) { px(ctx, x + 12, y + 6, '#fffbe0'); px(ctx, x + 11, y + 7, '#fffbe0'); px(ctx, x + 13, y + 7, '#fffbe0'); px(ctx, x + 12, y + 8, '#fffbe0'); }
  };
  /* water-level post next to the mother spring */
  Art.levelPost = function (ctx, x, y, level) {
    rect(ctx, x, y, 3, 14, '#e6d6b0'); rect(ctx, x, y, 3, 1, '#7a4f2a');
    for (var i = 2; i < 14; i += 3) px(ctx, x + 3, y + i, '#7a4f2a');
    var h = level === 'low' ? 3 : (level === 'high' ? 12 : 8);
    rect(ctx, x, y + 14 - h, 3, h, PAL.water);
  };

  /* mint tea: a small glass with green tea and a sprig */
  var baseIcon = Art.icon;
  Art.icon = function (ctx, id, opt) {
    if (id !== 'mintTea') return baseIcon(ctx, id, opt);
    ctx.clearRect(0, 0, 16, 16);
    rect(ctx, 4, 4, 8, 11, '#e8eef2'); rect(ctx, 5, 6, 6, 8, '#8fd14f'); rect(ctx, 5, 6, 6, 1, '#b8e070');
    rect(ctx, 4, 14, 8, 1, '#c8c8c0'); rect(ctx, 3, 3, 10, 1, '#f2c040');
    rect(ctx, 9, 1, 2, 3, '#3f9a4a'); rect(ctx, 11, 1, 2, 2, '#5cc46a');
    px(ctx, 6, 8, '#ffffff');
  };

  Art.weatherCanvas = function (type) {
    var c = document.createElement('canvas'); c.width = 16; c.height = 16; c.className = 'icon';
    Art.weatherIcon(c.getContext('2d'), type);
    return c;
  };
})(window.OD);
