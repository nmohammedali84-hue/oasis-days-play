/* Oasis Days — v1.9 "Oasis Pastimes" art, all original and drawn in code:
 *   16 x 16 icons (the six pastimes, the shovel, the four museum finds, trophies),
 *   things in the world (Sahm's perch at the desert edge and on your farm, the frying stand),
 *   pictures used inside the mini-games (the falcon, cups, the dallah, luqaimat),
 *   and the shelf in your tent (Oasis Museum, trophy shelf, falconry badge). */
(function (OD) {
  'use strict';
  // in the game OD.Art has the shared helpers; the Sprite Lab page loads this file on its own, so it gets simple stand-ins
  var Art = OD.Art || (OD.Art = {});
  if (!Art.f) Art.f = function (ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  if (!Art.q) Art.q = function (ctx, x, y, c) { ctx.fillStyle = c; ctx.fillRect(x, y, 0.5, 0.5); };
  if (!Art.sprite) { var cache = {}; Art.sprite = function (key, w, h, draw) { var c = cache[key]; if (!c) { c = cache[key] = document.createElement('canvas'); c.width = Math.ceil(w * 2); c.height = Math.ceil(h * 2); var g = c.getContext('2d'); g.scale(2, 2); draw(g); } return c; }; }
  if (!Art.put) Art.put = function (ctx, c, x, y) { ctx.drawImage(c, x, y, c.width / 2, c.height / 2); };
  if (!Art.softShadow) Art.softShadow = function (ctx, cx, cy, rx, ry, a) { ctx.fillStyle = 'rgba(70,40,20,' + (a || 0.2) + ')'; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
  var f = Art.f, q = Art.q;
  var A = OD.ArtPT = {};
  var PAL = {
    wood: '#7a4a26', woodD: '#5a3418', woodL: '#a8703c', brass: '#d9a441', brassD: '#a8742a', brassL: '#f6d77a',
    falcon: '#8a6240', falconD: '#5a3e26', falconL: '#e9dcc0', beak: '#f2c04a', ink: '#2a1a10',
    clay: '#c4703a', clayD: '#8e4a22', clayL: '#e8a060', silver: '#d6d6d2', silverD: '#9a9a96', pearl: '#f7f2ea', pearlS: '#d8cfc4',
    gold: '#f2c040', goldD: '#b8862e', bronze: '#c87a3a', bronzeD: '#8a4e22', red: '#b8322a', teal: '#2a8c8a', parch: '#ecd9a8', parchD: '#c8a86a'
  };
  A.PAL = PAL;
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }

  /* ================= icons (16 x 16) ================= */
  var ICONS = {
    pt_falcon: function (g) {           // a falcon's head with its hooked beak
      R(g, 4, 3, 8, 9, PAL.falconD); R(g, 5, 2, 6, 10, PAL.falcon); R(g, 6, 7, 5, 5, PAL.falconL);
      R(g, 9, 4, 2, 2, PAL.ink); R(g, 9, 4, 1, 1, '#fff'); R(g, 11, 5, 3, 2, PAL.beak); R(g, 13, 7, 1, 1, PAL.beak);
      R(g, 6, 12, 5, 3, PAL.falconD); R(g, 7, 9, 1, 3, PAL.falconD);
    },
    pt_race: function (g) {             // a camel's head and a red flag
      R(g, 2, 9, 6, 6, '#b07a44'); R(g, 4, 4, 3, 7, '#c58a4e'); R(g, 4, 3, 6, 3, '#c58a4e'); R(g, 9, 4, 2, 2, '#a86a3a'); R(g, 6, 4, 1, 1, PAL.ink);
      R(g, 12, 1, 1, 14, PAL.woodD); R(g, 13, 1, 3, 4, '#d83a2a'); R(g, 13, 2, 1, 1, '#fff');
    },
    pt_haggle: function (g) {           // a speech bubble and a coin
      R(g, 1, 1, 10, 7, '#fff8e8'); R(g, 1, 1, 10, 1, '#d8c8a8'); R(g, 3, 8, 2, 2, '#fff8e8');
      R(g, 3, 3, 2, 1, PAL.ink); R(g, 6, 3, 3, 1, PAL.ink); R(g, 3, 5, 5, 1, PAL.ink);
      R(g, 8, 8, 7, 7, PAL.goldD); R(g, 9, 9, 5, 5, PAL.gold); R(g, 11, 10, 1, 3, '#fff0b0');
    },
    pt_riddle: function (g) {           // a little gahwa cup and a question mark
      R(g, 2, 9, 7, 5, '#f3f0e6'); R(g, 2, 9, 7, 1, PAL.brass); R(g, 3, 14, 5, 1, '#d5cfbf'); R(g, 3, 10, 5, 1, '#8a5a1a');
      R(g, 10, 2, 4, 1, PAL.teal); R(g, 13, 3, 1, 3, PAL.teal); R(g, 11, 6, 2, 1, PAL.teal); R(g, 11, 7, 1, 2, PAL.teal); R(g, 11, 10, 1, 1, PAL.teal);
    },
    pt_luqaimat: function (g) {         // a bowl of golden dumplings with syrup
      R(g, 1, 9, 14, 2, PAL.woodL); R(g, 2, 11, 12, 3, PAL.wood); R(g, 4, 14, 8, 1, PAL.woodD);
      [[3, 6], [6, 5], [9, 6], [5, 8], [8, 8], [11, 8]].forEach(function (p) { R(g, p[0], p[1], 3, 3, '#e0a040'); R(g, p[0], p[1], 1, 1, '#ffe08a'); R(g, p[0] + 2, p[1] + 2, 1, 1, '#9a5a1a'); });
      R(g, 6, 5, 4, 1, '#6a2e10');
    },
    pt_treasure: function (g) {         // a torn map with a red X
      R(g, 1, 3, 14, 11, PAL.parchD); R(g, 2, 2, 12, 11, PAL.parch); R(g, 14, 6, 1, 3, PAL.parch);
      R(g, 3, 5, 3, 1, '#9a7a4a'); R(g, 4, 8, 4, 1, '#9a7a4a'); R(g, 3, 11, 2, 1, '#9a7a4a');
      [[9, 5], [10, 6], [11, 7], [12, 8], [12, 5], [11, 6], [10, 7], [9, 8]].forEach(function (p) { R(g, p[0], p[1], 1, 1, '#d83a2a'); });
    },
    pt_locked: function (g) {           // a small padlock
      R(g, 5, 2, 6, 2, '#8a8478'); R(g, 4, 3, 2, 5, '#8a8478'); R(g, 10, 3, 2, 5, '#8a8478');
      R(g, 3, 7, 10, 8, '#a8742a'); R(g, 4, 8, 8, 6, '#d9a441'); R(g, 7, 10, 2, 3, '#5a3418');
    },
    shovel: function (g) {              // a short digging shovel
      R(g, 9, 1, 4, 2, PAL.woodD); R(g, 10, 2, 2, 7, PAL.wood); R(g, 10, 3, 1, 5, PAL.woodL);
      R(g, 7, 9, 8, 2, '#7c828a'); R(g, 7, 10, 8, 3, '#a4abb2'); R(g, 8, 13, 6, 1, '#a4abb2'); R(g, 9, 14, 4, 1, '#7c828a'); R(g, 8, 10, 1, 3, '#cfd5da');
      R(g, 2, 13, 5, 2, '#c9a066'); R(g, 3, 12, 3, 1, '#ddb980');
    },
    mus_jar: function (g) { A.jar(g, 8, 15, 1); },
    mus_coins: function (g) { A.coins(g, 8, 13, 1); },
    mus_pearl: function (g) { A.pearl(g, 8, 13, 1); },
    mus_dallah: function (g) { A.dallah(g, 8, 15, 1); },
    trophy_1: function (g) { A.cup(g, 8, 15, 1, 1); }, trophy_2: function (g) { A.cup(g, 8, 15, 1, 2); }, trophy_3: function (g) { A.cup(g, 8, 15, 1, 3); }
  };
  A.ICONS = ICONS;
  var icon0 = Art.icon || function () { };
  Art.icon = function (ctx, id) {
    if (!ICONS[id]) return icon0.apply(Art, arguments);
    ctx.clearRect(0, 0, 16, 16);
    ICONS[id](ctx);
  };

  /* ================= small objects (drawn at any whole-number scale k; x = centre, y = bottom) ================= */
  A.jar = function (g, x, y, k) {
    function r(a, b, w, h, c) { R(g, x + a * k, y + b * k, w * k, h * k, c); }
    r(-4, -10, 8, 9, PAL.clayD); r(-5, -8, 10, 6, PAL.clayD); r(-4, -9, 7, 7, PAL.clay); r(-3, -12, 6, 2, PAL.clayD); r(-2, -13, 4, 1, PAL.clay);
    r(-3, -8, 1, 4, PAL.clayL); r(-4, -6, 8, 1, '#7a3a18'); r(-3, -1, 6, 1, PAL.clayD); r(1, -11, 1, 1, '#7a3a18');
  };
  A.coins = function (g, x, y, k) {
    function r(a, b, w, h, c) { R(g, x + a * k, y + b * k, w * k, h * k, c); }
    [[-6, -4], [-1, -6], [2, -3]].forEach(function (p) { r(p[0], p[1], 5, 4, PAL.silverD); r(p[0] + 1, p[1], 3, 3, PAL.silver); r(p[0] + 2, p[1] + 1, 1, 1, '#ffffff'); });
  };
  A.pearl = function (g, x, y, k) {
    function r(a, b, w, h, c) { R(g, x + a * k, y + b * k, w * k, h * k, c); }
    r(-6, -3, 12, 3, PAL.red); r(-5, -4, 10, 1, '#d84a3a'); r(-6, 0, 12, 1, '#8a2018');
    r(-2, -7, 4, 4, PAL.pearlS); r(-2, -7, 3, 3, PAL.pearl); r(-1, -6, 1, 1, '#ffffff');
  };
  A.dallah = function (g, x, y, k) {
    function r(a, b, w, h, c) { R(g, x + a * k, y + b * k, w * k, h * k, c); }
    r(-4, -6, 8, 5, PAL.brassD); r(-3, -6, 6, 5, PAL.brass); r(-2, -9, 4, 3, PAL.brass); r(-1, -12, 2, 3, PAL.brassD); r(-1, -13, 2, 1, PAL.brassL);
    r(3, -8, 2, 1, PAL.brassD); r(5, -10, 1, 2, PAL.brassD); r(6, -11, 1, 1, PAL.brassD);     // the long beak
    r(-5, -7, 1, 3, PAL.brassD); r(-4, -1, 8, 1, PAL.brassD); r(-2, -5, 1, 3, PAL.brassL);
  };
  /* a trophy cup: place 1 gold, 2 silver, 3 bronze */
  A.cup = function (g, x, y, k, place) {
    var c = [PAL.gold, PAL.silver, PAL.bronze][place - 1], d = [PAL.goldD, PAL.silverD, PAL.bronzeD][place - 1];
    function r(a, b, w, h, cc) { R(g, x + a * k, y + b * k, w * k, h * k, cc); }
    r(-4, -13, 8, 5, d); r(-3, -13, 6, 5, c); r(-6, -12, 2, 1, d); r(-6, -12, 1, 3, d); r(4, -12, 2, 1, d); r(5, -12, 1, 3, d);
    r(-1, -8, 2, 3, d); r(-3, -5, 6, 2, d); r(-4, -3, 8, 3, PAL.woodD); r(-2, -12, 1, 3, '#ffffff');
  };
  /* the falcon, perched, side view, about 10 x 12 (k = whole-number scale) */
  A.falconPerched = function (g, x, y, k, t, hood) {
    function r(a, b, w, h, c) { R(g, x + a * k, y + b * k, w * k, h * k, c); }
    var look = Math.sin(t * 0.9) > 0.55 ? 1 : 0;
    r(-3, -9, 6, 8, PAL.falconD); r(-2, -9, 5, 7, PAL.falcon); r(-1, -6, 3, 4, PAL.falconL); r(-1, -5, 1, 1, PAL.falconD); r(1, -4, 1, 1, PAL.falconD);
    r(-4, -7, 2, 6, PAL.falconD); r(-4, -1, 3, 1, PAL.falconD);                       // folded wing and tail
    r(-1 + look, -12, 4, 3, hood ? PAL.red : PAL.falconD); r(0 + look, -12, 3, 1, hood ? '#d84a3a' : PAL.falcon);
    if (!hood) { r(2 + look, -11, 1, 1, PAL.ink); }
    r(3 + look, -10, 1, 1, PAL.beak); r(-1, 0, 1, 1, PAL.beak); r(1, 0, 1, 1, PAL.beak);
  };
  /* the falcon flying, seen from below, wings up or down; dir 1 = right, -1 = left */
  A.falconFlying = function (g, x, y, k, t, dir) {
    function r(a, b, w, h, c) { R(g, x + a * k * dir - (dir < 0 ? w * k : 0), y + b * k, w * k, h * k, c); }
    var up = Math.floor(t * 9) % 2;
    r(-4, -1, 8, 3, PAL.falconD); r(-3, -1, 6, 2, PAL.falconL); r(4, -2, 2, 2, PAL.falconD); r(6, -1, 1, 1, PAL.beak); r(-6, 0, 2, 1, PAL.falconD);
    if (up) { r(-3, -5, 3, 4, PAL.falconD); r(1, -5, 3, 4, PAL.falcon); r(-4, -6, 2, 1, PAL.falconD); r(3, -6, 2, 1, PAL.falconD); }
    else { r(-3, 2, 3, 3, PAL.falconD); r(1, 2, 3, 3, PAL.falcon); r(-4, 5, 2, 1, PAL.falconD); r(3, 5, 2, 1, PAL.falconD); }
  };

  /* ================= things in the world (world units: 16 per tile) ================= */
  /* Sahm's block perch: a palm-wood post with a padded top, a falcon on it in the daytime */
  A.perch = function (ctx, X, Y, t, withFalcon, desert) {
    var c = Art.sprite('ptPerch' + (desert ? 'D' : ''), 20, 24, function (g) {
      f(g, 9, 9, 2, 13, PAL.woodD); f(g, 9.5, 9, 0.5, 13, PAL.woodL);
      f(g, 6, 8, 8, 2, PAL.wood); f(g, 6, 8, 8, 0.5, PAL.woodL); f(g, 7, 7, 6, 1, '#3a6a6a');         // padded top
      f(g, 5, 21, 10, 1.5, PAL.woodD);
      if (desert) { f(g, 14, 12, 1, 9, PAL.woodD); f(g, 13, 11, 4, 2, '#b8322a'); f(g, 13.5, 11.5, 1, 1, '#efe6d4'); }     // a little red pennant: the falconry ground
    });
    Art.softShadow(ctx, X + 8, Y + 14.5, 5, 1.4, 0.2);
    Art.put(ctx, c, X - 2, Y - 8);
    if (withFalcon) A.falconPerched(ctx, X + 8, Y - 1, 1, t + X * 0.1, false);      // about 12 px tall: a third of the farmer
  };
  /* the Thursday frying stand: a brazier, a pot of oil, a tray of luqaimat and a dallah */
  A.fryStand = function (ctx, X, Y, t) {
    var c = Art.sprite('ptFry', 20, 22, function (g) {
      f(g, 2, 10, 16, 8, PAL.woodD); f(g, 2, 10, 16, 1, PAL.woodL); f(g, 3, 18, 1, 3, PAL.woodD); f(g, 16, 18, 1, 3, PAL.woodD);
      f(g, 3, 7, 7, 3, '#3a3a3a'); f(g, 4, 6, 5, 1, '#5a5a5a'); f(g, 4, 7, 5, 1, '#d8a040');                    // pot of oil
      f(g, 11, 8, 6, 2, '#c8b08a'); [[11.5, 7], [13, 7], [14.5, 7.5], [12.5, 8]].forEach(function (p) { f(g, p[0], p[1], 1.5, 1.5, '#e0a040'); });  // tray of luqaimat
      f(g, 14, 3, 2.5, 4, PAL.brass); f(g, 14.5, 2, 1.5, 1, PAL.brassD); f(g, 16.5, 4, 1.5, 0.5, PAL.brassD);       // dallah
      f(g, 1, 0, 18, 1.5, PAL.teal); for (var i = 0; i < 6; i++) f(g, 1 + i * 3, 1.5, 1.5, 1, i % 2 ? '#efe6d4' : PAL.red);   // little awning
      f(g, 1.5, 1.5, 0.5, 9, PAL.woodD); f(g, 18, 1.5, 0.5, 9, PAL.woodD);
    });
    Art.softShadow(ctx, X + 8, Y + 14.5, 9, 1.6, 0.2);
    Art.put(ctx, c, X - 2, Y - 6);
    var st = Math.floor(t * 3) % 3;          // steam from the pot
    q(ctx, X + 3 + st * 0.5, Y - 1 - st, 'rgba(255,255,255,0.6)'); q(ctx, X + 5 - st * 0.5, Y - 2 - st * 0.5, 'rgba(255,255,255,0.5)');
  };

  /* ================= the shelf in your tent ================= */
  A.shelf = function (g, P, t) {
    g.imageSmoothingEnabled = false;
    g.setTransform(2, 0, 0, 2, 0, 0);
    var W = 240, H = 115;
    R(g, 0, 0, W, H, '#5a3a24');
    for (var i = 0; i < W; i += 12) R(g, i, 0, 1, H, '#523420');                  // the tent's back wall (woven)
    for (var j = 0; j < 3; j++) R(g, 0, 8 + j * 3, W, 1, j % 2 ? PAL.red : '#efe6d4');
    function board(y) { R(g, 6, y, W - 12, 4, PAL.wood); R(g, 6, y, W - 12, 1, PAL.woodL); R(g, 6, y + 4, W - 12, 1, '#2e1a0c'); R(g, 10, y + 5, 3, 6, PAL.woodD); R(g, W - 13, y + 5, 3, 6, PAL.woodD); }
    // top shelf: the Oasis Museum
    board(50);
    var TR = OD.TREASURE2, draw = { jar: A.jar, coins: A.coins, pearl: A.pearl, dallah: A.dallah };
    TR.finds.forEach(function (fd, k) {
      var x = 36 + k * 56, got = P.maps.found[fd.id];
      if (got) draw[fd.id](g, x, 50, 2);
      else { R(g, x - 8, 30, 16, 20, 'rgba(255,255,255,0.06)'); OD.Pastimes.D.t(g, '?', x, 34, 'rgba(255,240,210,0.35)', 12, 'center'); }
      OD.Pastimes.D.t(g, got ? fd.name : '…', x, 57, '#f3e2bd', 6, 'center');
    });
    OD.Pastimes.D.t(g, 'OASIS MUSEUM', W / 2, 16, '#f2c040', 7, 'center');
    // bottom shelf: trophies and the falconry badge
    board(100);
    var tr = P.race.trophies.slice(-6);
    if (!tr.length) OD.Pastimes.D.t(g, 'trophy shelf: race on a Friday', 80, 88, 'rgba(255,240,210,0.5)', 6, 'center');
    tr.forEach(function (x, k) { A.cup(g, 26 + k * 24, 100, 2, x.place); });
    // the badge: a falcon on a brass badge with level stars
    var bx = 200, by = 84;
    R(g, bx - 19, by - 17, 38, 34, PAL.brassD); R(g, bx - 18, by - 16, 36, 32, PAL.brass); R(g, bx - 16, by - 14, 32, 26, '#7a4a26');
    A.falconPerched(g, bx + 1, by + 10, 2, t, false);
    for (var s = 0; s < 5; s++) R(g, bx - 14 + s * 6, by + 13, 4, 3, s < P.falcon.level ? PAL.gold : '#5a3a24');
    OD.Pastimes.D.t(g, 'FALCONRY BADGE', bx, by - 26, '#f2c040', 6, 'center');   // the badge stands on the lower shelf
    g.setTransform(1, 0, 0, 1, 0, 0);
  };
})(window.OD);
