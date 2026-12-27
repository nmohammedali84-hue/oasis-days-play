/* Oasis Days — v5.0 "The Village Grows": the pictures (original pixel art, outline dark brown #3b2418, no black).
 *   every site, not begun: four pegs, a rope and a small sign
 *   the new well: the dug shaft with a ladder and a pile of stones; then a stone ring, a pulley and a palm roof
 *   the school and the clinic (3 x 2 tiles): the stone floor, the walls with a scaffold, then the finished house
 *   (the school: sand walls, a teal door, a sign in three colours and a slate; the clinic: white walls, a green door, herb pots and a bench) */
(function (OD) {
  'use strict';
  var TS = OD.TILE, O = '#3b2418', Art = OD.GrowArt = {};
  function R(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function B(ctx, x, y, w, h, c) { R(ctx, x, y, w, h, O); R(ctx, x + 0.5, y + 0.5, w - 1, h - 1, c); }      // a box with the outline
  function cfg() { return OD.GROW; }
  var SHADOW = 'rgba(59,36,24,0.25)', WOOD = '#9a6a3a', WOODL = '#c8945a', WOODD = '#7a4e28', STONE = '#b8ad9a', STONEL = '#d8cfbc', STONED = '#93897a', HOLE = '#6a4630';
  var PAL = {
    school: { wall: '#e3c690', wallL: '#f0dcae', wallD: '#c8a870', line: '#c6a468', roof: '#d0b078', door: '#2a8c8a', doorD: '#1f6a68' },
    clinic: { wall: '#f2ead8', wallL: '#fffaf0', wallD: '#d8ccb4', line: '#dccfb4', roof: '#e0d4bc', door: '#5f9a3e', doorD: '#467a2c' }
  };

  /* a site that is not begun: pegs, a rope, a sign */
  Art.plot = function (ctx, X, Y, W, H) {
    R(ctx, X + 2, Y + 4, W - 4, 1, '#a8824e'); R(ctx, X + 2, Y + H - 3, W - 4, 1, '#a8824e'); R(ctx, X + 2, Y + 4, 1, H - 7, '#a8824e'); R(ctx, X + W - 3, Y + 4, 1, H - 7, '#a8824e');
    [[X + 0.5, Y], [X + W - 3.5, Y], [X + 0.5, Y + H - 7], [X + W - 3.5, Y + H - 7]].forEach(function (p) { B(ctx, p[0], p[1], 3, 6.5, WOOD); R(ctx, p[0] + 0.5, p[1] + 0.5, 2, 1, '#b8443a'); });
    if (W > 20) { stonePile(ctx, X + 6, Y + H - 10); B(ctx, X + W - 14, Y + H - 8, 4.5, 3, '#c8a870'); B(ctx, X + W - 10, Y + H - 8, 4.5, 3, '#e3c690'); B(ctx, X + W - 12, Y + H - 10.5, 4.5, 3, '#c8a870'); }
    var cx = X + W / 2;
    B(ctx, cx - 1, Y + H - 9, 2, 7, WOOD); B(ctx, cx - 5, Y + H - 15, 10, 7, '#f6ead0'); R(ctx, cx - 3, Y + H - 13, 6, 0.5, WOODD); R(ctx, cx - 3, Y + H - 11.5, 4, 0.5, WOODD);
  };
  function stonePile(ctx, x, y) { B(ctx, x, y + 2, 4, 3, STONE); B(ctx, x + 3, y + 2.5, 3.5, 2.5, STONED); B(ctx, x + 1.5, y, 3.5, 3, STONEL); }

  /* stage: 0 not begun, 1 the shaft, 2 finished */
  Art.well = function (ctx, X, Y, stage, t) {
    if (!stage) return Art.plot(ctx, X, Y, 16, 16);
    if (stage === 1) {
      B(ctx, X + 2, Y + 5, 11, 8, HOLE); R(ctx, X + 4, Y + 7, 7, 4, '#4a3020');
      R(ctx, X + 4, Y + 1, 1, 9, O); R(ctx, X + 7, Y + 1, 1, 9, O); R(ctx, X + 4, Y + 3, 4, 0.5, WOOD); R(ctx, X + 4, Y + 5.5, 4, 0.5, WOOD); R(ctx, X + 4, Y + 8, 4, 0.5, WOOD);      // a ladder
      stonePile(ctx, X + 10, Y + 10); R(ctx, X - 1, Y + 12, 3, 2, '#c9a878'); R(ctx, X - 0.5, Y + 11, 2, 1, '#d8ba8c');      // stones, and the sand that was dug out
      return;
    }
    R(ctx, X + 1, Y + 14.5, 14, 1.5, SHADOW);
    [X + 1, X + 12.5].forEach(function (px) { B(ctx, px, Y - 10, 2.5, 17, WOOD); R(ctx, px + 0.5, Y - 9.5, 0.5, 16, WOODL); });      // two posts
    B(ctx, X + 1, Y + 6, 14, 9, STONE); R(ctx, X + 1.5, Y + 9.5, 13, 0.5, STONED); R(ctx, X + 1.5, Y + 12, 13, 0.5, STONED);      // the stone ring: front
    [4, 9, 13].forEach(function (dx) { R(ctx, X + dx, Y + 6.5, 0.5, 3, STONED); }); [6.5, 11].forEach(function (dx) { R(ctx, X + dx, Y + 10, 0.5, 2, STONED); });
    B(ctx, X + 1, Y + 3, 14, 4.5, STONEL); R(ctx, X + 3, Y + 4, 10, 2.5, '#3f8fb0'); R(ctx, X + 4 + (Math.sin((t || 0) * 2) > 0 ? 1 : 0), Y + 4.5, 3, 0.5, '#bfe6f2');      // the rim and the water
    R(ctx, X + 3, Y - 7.5, 10, 1.5, WOODD); R(ctx, X + 7.5, Y - 6, 0.5, 7, '#e8dcc0'); B(ctx, X + 6, Y + 0.5, 4, 4, '#a87840'); R(ctx, X + 6.5, Y + 2, 3, 0.5, WOODD);      // the beam, the rope, the bucket
    B(ctx, X - 1, Y - 14, 18, 5, '#c8a050'); R(ctx, X - 0.5, Y - 13.5, 17, 1, '#e0c078'); for (var i = 0; i < 6; i++) R(ctx, X + 1 + i * 3, Y - 12, 0.5, 2.5, '#a07c38');      // the palm roof
    R(ctx, X - 2, Y + 13, 2, 2, '#5f9a3e'); R(ctx, X - 1.5, Y + 12.5, 1, 1, '#e88aa0'); R(ctx, X + 16, Y + 12, 2, 2, '#5f9a3e'); R(ctx, X + 16.5, Y + 11.5, 1, 1, '#f0d060');      // flowers where the water spills
  };

  /* stage: 0 not begun, 1 the floor, 2 the walls, 3 finished. kind: 'school' or 'clinic' */
  Art.house = function (ctx, X, Y, kind, stage, t) {
    var p = PAL[kind], i;
    if (!stage) return Art.plot(ctx, X, Y, 48, 32);
    if (stage === 1) {
      B(ctx, X + 1, Y + 12, 46, 19, '#c9bea8');
      for (i = 1; i < 5; i++) R(ctx, X + 1 + i * 9.2, Y + 12.5, 0.5, 18, '#a89c86');
      R(ctx, X + 1.5, Y + 18, 45, 0.5, '#a89c86'); R(ctx, X + 1.5, Y + 24, 45, 0.5, '#a89c86'); R(ctx, X + 1.5, Y + 12.5, 45, 1, '#ddd4c2');
      for (i = 0; i < 3; i++) B(ctx, X + 33 + i * 4, Y + 8, 4.5, 3, p.wallD); B(ctx, X + 35, Y + 5.5, 4.5, 3, p.wall); B(ctx, X + 39, Y + 5.5, 4.5, 3, p.wallD);      // mud bricks waiting
      stonePile(ctx, X + 3, Y + 6);
      return;
    }
    function bricks(top) {      // soft brick rows, like the village's other walls
      for (var y = top; y < Y + 28; y += 4) { R(ctx, X + 1.5, y, 45, 0.5, p.line); for (var x = X + ((y - top) % 8 ? 6 : 2); x < X + 45; x += 9) R(ctx, x, y + 0.5, 0.5, 3.5, p.line); }
    }
    if (stage === 2) {
      [3, 12, 30, 41].forEach(function (dx, n) { B(ctx, X + dx, Y - 2 - (n % 2) * 2, 6, 5 + (n % 2) * 2, p.wall); });      // the top row is not finished
      B(ctx, X + 1, Y + 1, 46, 30, p.wall); R(ctx, X + 1.5, Y + 1.5, 45, 1, p.wallL); bricks(Y + 5);
      B(ctx, X + 19.5, Y + 12, 9, 19, HOLE); B(ctx, X + 6, Y + 8, 8, 9, HOLE); B(ctx, X + 34, Y + 8, 8, 9, HOLE);      // the door and the windows are still open
      B(ctx, X - 2, Y - 8, 2, 39, WOOD); B(ctx, X + 15, Y - 8, 2, 39, WOOD); B(ctx, X - 2, Y + 3, 19, 2, WOODL); B(ctx, X - 2, Y + 17, 19, 2, WOODL);      // a scaffold
      R(ctx, X + 44, Y - 6, 1, 37, O); R(ctx, X + 47, Y - 6, 1, 37, O); for (i = 0; i < 9; i++) R(ctx, X + 44, Y - 3 + i * 4, 4, 0.5, WOOD);      // a ladder
      return;
    }
    R(ctx, X + 2, Y + 30.5, 45, 1.5, SHADOW);
    B(ctx, X + 1, Y - 5, 46, 36, p.wall); bricks(Y + 1); R(ctx, X + 1.5, Y + 27, 45, 3.5, p.wallD); R(ctx, X + 1.5, Y - 4.5, 1, 31.5, p.wallL); R(ctx, X + 43.5, Y - 4.5, 3, 35, 'rgba(59,36,24,0.12)');      // light from the top-left
    B(ctx, X, Y - 9, 48, 5, p.roof); R(ctx, X + 0.5, Y - 8.5, 47, 1, p.wallL);      // the roof edge
    [0, 22, 44].forEach(function (dx) { B(ctx, X + dx, Y - 11.5, 4, 3.5, p.roof); });
    for (i = 0; i < 7; i++) R(ctx, X + 5 + i * 6.2, Y - 2.5, 2, 1.5, WOODD);      // the ends of the roof beams
    B(ctx, X + 20.5, Y + 9.5, 7, 3, p.door); B(ctx, X + 19.5, Y + 11, 9, 20, p.door); R(ctx, X + 21, Y + 10, 6, 1.5, p.door);      // the door, with a round top
    R(ctx, X + 23.75, Y + 10, 0.5, 20.5, p.doorD); R(ctx, X + 20, Y + 20, 8, 0.5, p.doorD); R(ctx, X + 25, Y + 22, 1, 1, '#e0a820');
    R(ctx, X + 18, Y + 30, 12, 1.5, STONE);
    [6, 34].forEach(function (dx) { B(ctx, X + dx, Y + 7, 8, 10, '#f6ead0'); R(ctx, X + dx + 0.5, Y + 7.5, 2.5, 9, p.door); R(ctx, X + dx + 5, Y + 7.5, 2.5, 9, p.door); R(ctx, X + dx + 0.5, Y + 12, 7, 0.5, p.doorD); B(ctx, X + dx - 1, Y + 16.5, 10, 1.5, STONEL); });
    B(ctx, X + 17, Y + 2, 14, 5, '#f6ead0');
    if (kind === 'school') {
      R(ctx, X + 19.5, Y + 3.5, 2, 2, '#b8443a'); R(ctx, X + 23, Y + 3.5, 2, 2, '#e0a820'); R(ctx, X + 26.5, Y + 3.5, 2, 2, '#2a8c8a');      // the sign: three letters
      B(ctx, X + 29.5, Y + 19, 5, 8, '#4a5a50'); R(ctx, X + 30.5, Y + 20.5, 3, 0.5, '#f6ead0'); R(ctx, X + 30.5, Y + 22, 2, 0.5, '#f6ead0'); R(ctx, X + 30.5, Y + 23.5, 3, 0.5, '#f6ead0');      // a slate by the door
    } else {
      R(ctx, X + 22, Y + 3, 2.5, 2.5, '#5f9a3e'); R(ctx, X + 24.5, Y + 3.5, 2, 1.5, '#8fc060'); R(ctx, X + 21.5, Y + 5, 0.5, 1, '#467a2c');      // the sign: a herb leaf
      [15, 30.5].forEach(function (dx) { R(ctx, X + dx, Y + 22.5, 2.5, 3.5, '#5f9a3e'); R(ctx, X + dx + 1, Y + 21.5, 1.5, 1.5, '#8fc060'); B(ctx, X + dx - 0.5, Y + 26, 3.5, 4.5, '#b8703a'); });      // two herb pots
      B(ctx, X + 35, Y + 24, 9, 2, WOODL); R(ctx, X + 35.5, Y + 26, 1, 4, O); R(ctx, X + 42.5, Y + 26, 1, 4, O);      // a bench to wait on
    }
  };

  Art.draw = function (ctx, id, stage, X, Y, t) { if (id === 'well') Art.well(ctx, X, Y, stage, t); else Art.house(ctx, X, Y, id, stage, t); };
  Art.sprites = function (ctx, area, t, push) {
    var D = cfg(), s = OD.Game.state;
    if (area.id !== D.area) return;
    D.order.forEach(function (id) {
      var p = D.projects[id];
      push(p.y * TS + p.h * TS - 2, function () { Art.draw(ctx, id, s ? OD.Grow.stage(s, id) : 0, p.x * TS, p.y * TS, t); });
    });
  };
  /* the picture in the window: 128 x 112, two times the size */
  Art.picture = function (cv, id, stage) {
    var p = cfg().projects[id], g = cv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false;
    if (p.w === 1) g.setTransform(3, 0, 0, 3, 64 - 24, 3 * 17); else g.setTransform(2, 0, 0, 2, 64 - p.w * TS, 2 * (54 - p.h * TS));      // the small well is drawn bigger
    Art.draw(g, id, stage, 0, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
  };
})(window.OD);
