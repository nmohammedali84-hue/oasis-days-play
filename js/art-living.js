/* Oasis Days — v1.3 "Living Oasis" art, part 1: the land. All original pixel art drawn in
 * code. Every tile is 16 world units = 32 screen pixels (the canvas has 2x pixels), so the
 * detail here is drawn on a 0.5-unit grid ("fine pixels"). Light always comes from the
 * top-left: highlights on top / left edges, shade and soft shadows to the bottom-right.
 *
 *   Ground tiles (drawn once per place): sand, packed village earth, grass, the field,
 *   rock cliffs, mud-brick walls, palm-frond (areesh) fences, rocks, dunes, decorations.
 *   Every frame: soil plots, water with shimmer, crops (4 stages), date palms (swaying),
 *   the ghaf tree, Uncle Saeed's house, the well, the souq stall, the tent, the shelter.
 *   Big pictures are drawn once into small cached canvases (sprite()) for speed.
 * Characters, the camel, portraits and the logo: art-people.js. Moving life, light and
 * weather: life.js. */
(function (OD) {
  'use strict';
  var Art = OD.Art, TS = OD.TILE, hash = Art.hash;
  function now() { return OD.Game ? OD.Game.time : 0; }
  function f(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function q(ctx, x, y, c) { ctx.fillStyle = c; ctx.fillRect(x, y, 0.5, 0.5); }
  function snap(v) { return Math.round(v * 2) / 2; }
  Art.f = f; Art.q = q;

  /* ---------- cached sprites ---------- */
  var cache = {};
  /* draw(g) once into a canvas w x h units (2 px per unit); returns the canvas */
  function sprite(key, w, h, draw) {
    var c = cache[key];
    if (!c) {
      c = document.createElement('canvas');
      c.width = Math.ceil(w * 2); c.height = Math.ceil(h * 2);
      var g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.scale(2, 2);
      draw(g);
      cache[key] = c;
    }
    return c;
  }
  function put(ctx, c, x, y) { ctx.drawImage(c, x, y, c.width / 2, c.height / 2); }
  Art.sprite = sprite; Art.put = put;
  /* soft ground shadow (light from the top-left, so it leans right) */
  function shadow(ctx, cx, cy, rx, ry, a) {
    var on = ctx.canvas && ctx.canvas.id; if (on === 'half') return;                  // v3.5 the real shadow is being drawn (depth.js)
    if (on === 'stand') { rx *= 0.75; a = (a || 0.2) * 0.8; }
    var k = ctx.canvas && ctx.canvas.id === 'view' && OD.Golden && OD.Golden.shadowK ? OD.Golden.shadowK() : 1;   // v2.2 long golden-hour shadows
    if (k > 1.01) { cx += rx * (k - 1) * 0.85; rx *= k; }
    ctx.fillStyle = 'rgba(70,40,20,' + (a || 0.2) + ')';
    ctx.beginPath(); ctx.ellipse(cx + rx * 0.12, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(70,40,20,' + ((a || 0.2) * 0.7) + ')';
    ctx.beginPath(); ctx.ellipse(cx + rx * 0.12, cy, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2); ctx.fill();
  }
  Art.softShadow = shadow;

  /* ---------- palette: warm, limited ---------- */
  var MOOD = {
    farm: { b: ['#e8c88e', '#e5c387', '#ebcd96'], l: '#f6e3b8', d: '#d3ad73', dd: '#c09660', sp: '#c79f68' },
    village: { b: ['#dcbb86', '#d8b680', '#dfc08d'], l: '#ecd4a6', d: '#c6a26e', dd: '#b08c5a', sp: '#b99460' },
    valley: { b: ['#d6cb98', '#d1c690', '#dad0a0'], l: '#e8e0b8', d: '#bdb27e', dd: '#a89c69', sp: '#aaa070' }
  };
  /* v1.5: the ground changes with the season — greener in winter, bleached in summer, warmer in autumn */
  var SEASON_MIX = { winter: ['#b8c888', 0.16], spring: ['#d8d098', 0.04], summer: ['#f6e8c8', 0.18], autumn: ['#d8a060', 0.10] };
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(a, b, k) { var x = hex(a), y = hex(b); return '#' + [0, 1, 2].map(function (i) { var v = Math.round(x[i] + (y[i] - x[i]) * k); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function season() { return OD.Render && OD.Render.season ? OD.Render.season() : 'winter'; }
  Art.seasonNow = season;
  var moodCache = {};
  function seasonal(m, key) {
    var sid = season(), ck = key + sid;
    if (moodCache[ck]) return moodCache[ck];
    var sm = SEASON_MIX[sid] || SEASON_MIX.spring, out = {};
    Object.keys(m).forEach(function (k) { out[k] = Array.isArray(m[k]) ? m[k].map(function (c) { return mix(c, sm[0], sm[1]); }) : mix(m[k], sm[0], sm[1]); });
    return (moodCache[ck] = out);
  }
  function mood() { var id = (OD.Map && OD.Map.mood) || 'farm'; return seasonal(MOOD[id] || MOOD.farm, id); }
  var PEB = ['#a68e6c', '#bba585', '#8f7a5c'];

  function pebble(ctx, x, y, big) {
    x = snap(x); y = snap(y);
    f(ctx, x + 0.5, y + (big ? 1.5 : 1), big ? 2.5 : 1.5, 0.5, 'rgba(80,50,25,0.28)');
    f(ctx, x, y, big ? 2.5 : 1.5, big ? 1.5 : 1, PEB[big ? 2 : 0]);
    q(ctx, x, y, '#dccbaa');
    if (big) { q(ctx, x + 0.5, y, '#cdb994'); f(ctx, x + 1, y + 1, 1.5, 0.5, '#7a664a'); }
  }
  Art.pebble = pebble;

  /* sand: three base tones so neighbours differ, blotches, wind ripples, pebbles, specks */
  function sandBase(ctx, tx, ty, m) {
    var X = tx * TS, Y = ty * TS, i;
    f(ctx, X, Y, TS, TS, m.b[Math.floor(hash(tx, ty, 11) * 3)]);
    for (i = 0; i < 7; i++) {
      var bx = X + Math.floor(hash(tx * 7 + i, ty, 21) * 28) / 2, by = Y + Math.floor(hash(tx, ty * 5 + i, 22) * 30) / 2;
      f(ctx, bx, by, 1 + (i % 3) * 0.5, 0.5, i % 2 ? m.l : m.d);
    }
    var rows = hash(tx, ty, 23) < 0.7 ? 1 + Math.floor(hash(tx, ty, 24) * 2) : 0;
    var curve = [0.5, 0, 0, -0.5, -0.5, -0.5, 0, 0, 0.5];
    for (var r = 0; r < rows; r++) {
      var ry = Y + 3 + r * 6 + Math.floor(hash(tx, ty + r, 25) * 6) / 2, rx = X + Math.floor(hash(tx + r, ty, 26) * 12) / 2;
      for (var k = 0; k < curve.length; k++) {
        var xx = rx + k;
        if (xx > X + 15.5) break;
        q(ctx, xx, ry + curve[k] - 0.5, m.l); q(ctx, xx + 0.5, ry + curve[k] - 0.5, m.l);
        q(ctx, xx, ry + curve[k], m.d); q(ctx, xx + 0.5, ry + curve[k], m.d);
      }
    }
    for (i = 0; i < 6; i++) q(ctx, X + Math.floor(hash(tx, ty, 30 + i) * 32) / 2, Y + Math.floor(hash(tx, ty, 40 + i) * 32) / 2, i % 2 ? m.sp : m.l);
    var h = hash(tx, ty, 27);
    if (h > 0.6) pebble(ctx, X + 2 + hash(tx, ty, 28) * 11, Y + 2 + hash(tx, ty, 29) * 11, h > 0.93);
  }
  Art.sand = function (ctx, tx, ty) { sandBase(ctx, tx, ty, mood()); };
  /* village: packed earth with a few flat paving stones */
  Art.villageGround = function (ctx, tx, ty) {
    sandBase(ctx, tx, ty, MOOD.village);
    if (hash(tx, ty, 61) < 0.22) {
      var X = tx * TS + 2 + Math.floor(hash(tx, ty, 62) * 8), Y = ty * TS + 3 + Math.floor(hash(tx, ty, 63) * 8);
      f(ctx, X, Y + 0.5, 5, 3, '#b39a74'); f(ctx, X, Y, 5, 3, '#cdb48a'); f(ctx, X, Y, 5, 0.5, '#e2cda6'); f(ctx, X + 4.5, Y, 0.5, 3, '#a88d66');
    }
  };
  /* grass: sand with green patches and tufts */
  /* v1.5: tufts are drawn every frame so they can sway in the wind; colours follow the season */
  var TUFT_COLS = { winter: ['#4a8a2e', '#5f9a3a', '#82b84e', '#a6d06a'], spring: ['#4d702a', '#5f8634', '#7ea245', '#b9cf6a'],
    summer: ['#8a7a32', '#a8963e', '#c8b45c', '#e2d088'], autumn: ['#7a6a2a', '#9a8434', '#bc9c4a', '#d6b866'] };
  function tuftDraw(ctx, x, y, s, lean, C) {
    f(ctx, x - 0.5, y + 0.5, 3, 0.5, 'rgba(60,70,20,0.25)');
    var l = lean * 0.5;
    q(ctx, x + l, y - 1.5 * s, C[2]); q(ctx, x, y - 1, C[1]); q(ctx, x, y - 0.5, C[0]); q(ctx, x, y, C[0]);
    q(ctx, x - 0.5, y - 1, C[1]); q(ctx, x - 1 + l, y - 1.5, C[2]); q(ctx, x - 0.5, y - 0.5, C[0]);
    q(ctx, x + 0.5, y - 0.5, C[1]); q(ctx, x + 1, y - 1, C[1]); q(ctx, x + 1.5 + l * 2, y - 2 * s, C[3]); q(ctx, x + 1 + l, y - 1.5, C[2]);
  }
  function tuft(ctx, x, y, s) {
    x = snap(x); y = snap(y); s = s || 1;
    if (Art.tuftCollect) { Art.tuftCollect.push([x, y, s]); return; }
    tuftDraw(ctx, x, y, s, 0, TUFT_COLS[season()] || TUFT_COLS.spring);
  }
  Art.tuft = tuft;
  /* every frame: the tufts lean with the wind (always a gentle sway on calm days) */
  Art.drawTufts = function (ctx, area, t) {
    var list = area.tufts; if (!list || !list.length) return;
    var C = TUFT_COLS[season()] || TUFT_COLS.spring, wl = OD.Weather && OD.Weather.wind ? OD.Weather.wind() : 0;
    var speed = 1.4 + wl * 1.8, amp = wl === 2 ? 2 : (wl === 1 ? 1.4 : 1);
    for (var i = 0; i < list.length; i++) {
      var p = list[i], lean = Math.round(Math.sin(t * speed + p[0] * 0.21 + p[1] * 0.13) * amp + (wl === 2 ? 0.6 : 0));
      tuftDraw(ctx, p[0], p[1], p[2], lean, C);
    }
  };
  Art.grass = function (ctx, tx, ty) {
    var X = tx * TS, Y = ty * TS, i;
    sandBase(ctx, tx, ty, mood());
    for (i = 0; i < 4; i++) {
      var gx = X + Math.floor(hash(tx, ty, 50 + i) * 22) / 2, gy = Y + Math.floor(hash(tx, ty, 54 + i) * 22) / 2;
      f(ctx, gx, gy, 4, 2.5, 'rgba(120,150,60,0.28)'); f(ctx, gx + 0.5, gy + 0.5, 3, 1.5, 'rgba(110,145,55,0.3)');
    }
    for (i = 0; i < 5; i++) tuft(ctx, X + 1.5 + hash(tx, ty, 60 + i) * 13, Y + 3 + hash(tx, ty, 65 + i) * 12, 1);
  };
  /* the field before it is worked: dry earth with clods and fine cracks */
  Art.field = function (ctx, tx, ty) {
    var X = tx * TS, Y = ty * TS, i;
    f(ctx, X, Y, TS, TS, ['#c19661', '#bd915c', '#c49a66'][Math.floor(hash(tx, ty, 71) * 3)]);
    for (i = 0; i < 9; i++) {
      var cx = X + Math.floor(hash(tx, ty, 72 + i) * 30) / 2, cy = Y + Math.floor(hash(tx, ty, 82 + i) * 30) / 2;
      f(ctx, cx, cy, 1, 0.5, '#d4ad78'); q(ctx, cx, cy + 0.5, '#9c7243');
    }
    var k = Math.floor(hash(tx, ty, 91) * 3);
    for (i = 0; i < 6; i++) q(ctx, X + 3 + k * 3 + i * 0.5, Y + 4 + (i % 2) * 0.5 + k * 2, '#a07548');
    f(ctx, X, Y + 15.5, 16, 0.5, 'rgba(110,75,40,0.25)');
    // v1.5: greener fields in winter (a few green shoots), drier in summer
    var sid = season();
    if (sid === 'winter') { f(ctx, X, Y, TS, TS, 'rgba(120,160,70,0.14)'); for (i = 0; i < 4; i++) q(ctx, X + 1 + Math.floor(hash(tx, ty, 95 + i) * 28) / 2, Y + 1 + Math.floor(hash(tx, ty, 99 + i) * 28) / 2, '#6fa244'); }
    else if (sid === 'summer') f(ctx, X, Y, TS, TS, 'rgba(250,230,190,0.12)');
  };

  /* worked soil (every frame, cached per look): furrows; wet soil is clearly darker */
  var SOIL = {
    dry: { base: '#94613a', ridge: '#ad7746', top: '#c08a55', furrow: '#6f4528', deep: '#5a371f', speck: '#c99a63' },
    wet: { base: '#5f3c22', ridge: '#704a2b', top: '#82583a', furrow: '#45291a', deep: '#331d11', speck: '#93704c' }
  };
  Art.soil = function (ctx, tx, ty, wet) {
    var v = Math.floor(hash(tx, ty, 101) * 3), key = 'soil' + (wet ? 'w' : 'd') + v;
    var c = sprite(key, 16, 16, function (g) {
      var P = wet ? SOIL.wet : SOIL.dry, i;
      f(g, 0, 0, 16, 16, P.base);
      for (i = 0; i < 4; i++) {
        var y = 1 + i * 4;
        f(g, 0.5, y, 15, 1.5, P.ridge); f(g, 0.5, y, 15, 0.5, P.top);
        f(g, 0.5, y + 2, 15, 1, P.furrow); f(g, 1, y + 2.5, 14, 0.5, P.deep);
      }
      for (i = 0; i < 10; i++) q(g, 1 + Math.floor(hash(v, i, 103) * 28) / 2, 1 + Math.floor(hash(i, v, 104) * 28) / 2, P.speck);
      if (wet) for (i = 0; i < 5; i++) f(g, 2 + Math.floor(hash(v, i, 105) * 22) / 2, 1.5 + i * 3, 1, 0.5, 'rgba(190,220,240,0.35)');
      f(g, 0, 0, 16, 0.5, 'rgba(255,230,190,0.18)'); f(g, 0, 0, 0.5, 16, 'rgba(255,230,190,0.12)');
      f(g, 0, 15.5, 16, 0.5, 'rgba(40,20,10,0.35)'); f(g, 15.5, 0, 0.5, 16, 'rgba(40,20,10,0.25)');
    });
    put(ctx, c, tx * TS, ty * TS);
  };

  /* water: deep middle, light shallows and a wet-sand rim where land touches, moving shimmer */
  function wetAt(x, y) {
    var M = OD.Map;
    if (!M || !M.inside(x, y)) return true;
    var t = M.get(x, y), T = OD.MapT;
    return t === T.WATER || t === T.BRIDGE || t === T.SPRING || t === T.DRY || t === T.BROKEN || t === T.EXIT;
  }
  Art.water = function (ctx, tx, ty, time) {
    var X = tx * TS, Y = ty * TS, t = time || 0;
    var up = wetAt(tx, ty - 1), dn = wetAt(tx, ty + 1), lf = wetAt(tx - 1, ty), rt = wetAt(tx + 1, ty);
    // one continuous colour (deeper where water is on all sides), with soft darker ripples
    f(ctx, X, Y, TS, TS, up && dn && lf && rt ? '#2a6f98' : '#2f78a0');
    for (var r = 0; r < 2; r++) { var ry = Y + 4 + r * 7 + Math.floor(hash(tx, ty, 125 + r) * 4); f(ctx, X + Math.floor(hash(tx, ty, 127 + r) * 16) / 2, ry, 5, 0.5, 'rgba(20,60,90,0.35)'); }
    // shallows and rim
    if (!up) { f(ctx, X, Y, 16, 2, '#c49b62'); f(ctx, X, Y + 2, 16, 1, '#9a7b52'); f(ctx, X, Y + 3, 16, 1.5, '#4f9cc0'); }
    if (!dn) { f(ctx, X, Y + 14.5, 16, 1.5, '#b88f58'); f(ctx, X, Y + 13, 16, 1.5, '#3f8fb6'); }
    if (!lf) { f(ctx, X, Y, 1.5, 16, '#c49b62'); f(ctx, X + 1.5, Y, 1.5, 16, '#4f9cc0'); }
    if (!rt) { f(ctx, X + 14.5, Y, 1.5, 16, '#a9834f'); f(ctx, X + 13, Y, 1.5, 16, '#3a87ad'); }
    // shimmer: little light streaks that drift with the flow
    for (var i = 0; i < 3; i++) {
      var ph = hash(tx, ty, 120 + i), sx = X + ((ph * 16 + t * (3 + i)) % 13) + 1, sy = Y + 3 + i * 4 + Math.floor(ph * 2);
      var a = 0.35 + 0.35 * Math.sin(t * 2.2 + ph * 9 + i);
      if (a > 0.3) { ctx.fillStyle = 'rgba(214,242,250,' + a.toFixed(2) + ')'; ctx.fillRect(snap(sx), sy, 2, 0.5); ctx.fillRect(snap(sx) + 0.5, sy - 0.5, 1, 0.5); }
    }
    if (Math.sin(t * 1.3 + tx * 1.7 + ty) > 0.85) q(ctx, X + 4 + (tx * 5 % 8), Y + 6 + (ty * 3 % 5), '#ffffff');
  };

  /* rock cliffs: a rough top, and a shaded face with layers where the cliff drops */
  function cliffAt(x, y) { var M = OD.Map; if (!M.inside(x, y)) return true; return M.get(x, y) === OD.MapT.CLIFF; }
  Art.cliff = function (ctx, tx, ty) {
    var X = tx * TS, Y = ty * TS, i, face = !cliffAt(tx, ty + 1), lf = cliffAt(tx - 1, ty), rt = cliffAt(tx + 1, ty);
    f(ctx, X, Y, TS, TS, '#a88d68');
    for (i = 0; i < 8; i++) {
      var bx = X + Math.floor(hash(tx, ty, 130 + i) * 26) / 2, by = Y + Math.floor(hash(tx, ty, 140 + i) * 20) / 2;
      f(ctx, bx, by, 2.5, 1.5, i % 2 ? '#b99d76' : '#9a7f5c'); f(ctx, bx, by, 2.5, 0.5, '#cdb48c'); f(ctx, bx + 2, by + 0.5, 0.5, 1, '#7d6446');
    }
    if (face) {
      f(ctx, X, Y + 8, TS, 8, '#8a7052');
      for (i = 0; i < 3; i++) f(ctx, X, Y + 9 + i * 2.5, TS, 0.5, i % 2 ? '#79603f' : '#9b8160');
      for (i = 0; i < 4; i++) { var cx = X + 1 + Math.floor(hash(tx, ty, 150 + i) * 28) / 2; f(ctx, cx, Y + 9, 0.5, 6, '#634d33'); q(ctx, cx - 0.5, Y + 9, '#b0956f'); }
      f(ctx, X, Y + 8, TS, 0.5, '#d1b88e');
      f(ctx, X, Y + 15, TS, 1, '#55412b');
    }
    if (!lf) { f(ctx, X, Y, 1, face ? 16 : 16, '#c8ad84'); f(ctx, X + 1, Y, 0.5, 16, '#b49a74'); }
    if (!rt) { f(ctx, X + 15, Y, 1, 16, '#6e5639'); }
    if (hash(tx, ty, 160) < 0.25 && !face) tuft(ctx, X + 4 + hash(tx, ty, 161) * 8, Y + 6 + hash(tx, ty, 162) * 4, 0.8);
  };
  /* mud-brick wall */
  Art.wall = function (ctx, tx, ty) {
    var X = tx * TS, Y = ty * TS, r, b;
    f(ctx, X, Y, TS, TS, '#a97c4c');
    for (r = 0; r < 4; r++) {
      var off = (r + tx) % 2 ? 0 : -3;
      for (b = 0; b < 4; b++) {
        var bx = X + off + b * 6, by = Y + 1 + r * 4;
        var x0 = Math.max(X, bx), x1 = Math.min(X + 16, bx + 5.5);
        if (x1 <= x0) continue;
        var tone = ['#c99c65', '#c39560', '#cfa36d'][Math.floor(hash(tx * 4 + b, ty * 4 + r, 170) * 3)];
        f(ctx, x0, by, x1 - x0, 3.5, tone); f(ctx, x0, by, x1 - x0, 0.5, '#dfb984'); f(ctx, x0, by + 3, x1 - x0, 0.5, '#9e7244');
        if (hash(tx + b, ty + r, 171) < 0.3) { q(ctx, x0 + 1.5, by + 1.5, '#e8c592'); q(ctx, x0 + 2.5, by + 2, '#8e6438'); }
      }
    }
    f(ctx, X, Y, TS, 1, '#e3c08c');
    if (hash(tx, ty, 172) < 0.2) { var cx = X + 4 + hash(tx, ty, 173) * 8; f(ctx, cx, Y + 4, 0.5, 3, '#7e5530'); f(ctx, cx + 0.5, Y + 6.5, 0.5, 2.5, '#7e5530'); }
  };
  /* palm-frond (areesh) fence: bundles of dried fronds, posts, rope bindings */
  Art.fence = function (ctx, tx, ty) {
    var X = tx * TS, Y = ty * TS, i;
    sandBase(ctx, tx, ty, mood());
    f(ctx, X, Y + 13.5, 16, 2, 'rgba(80,50,25,0.25)');
    for (i = 0; i < 16; i++) {
      var x = X + i, top = Y + 1 + Math.floor(hash(tx * 16 + i, ty, 180) * 3);
      var c = ['#cfa75e', '#b88f4a', '#d8b56e', '#a98242'][(i + tx) % 4];
      f(ctx, x, top, 1, Y + 14 - top, c);
      q(ctx, x, top, '#e8cd8e'); q(ctx, x + 0.5, top + 0.5, '#9a7a3e');
      f(ctx, x + 0.5, top + 1, 0.5, Y + 13 - top, 'rgba(90,60,25,0.35)');
    }
    f(ctx, X, Y + 5, 16, 1, '#7a5530'); f(ctx, X, Y + 5, 16, 0.5, '#a07040');
    f(ctx, X, Y + 10, 16, 1, '#7a5530'); f(ctx, X, Y + 10, 16, 0.5, '#a07040');
    if (tx % 3 === 0) { f(ctx, X + 0.5, Y, 2, 14.5, '#6e4a28'); f(ctx, X + 0.5, Y, 0.5, 14.5, '#9a6c3c'); f(ctx, X + 0.5, Y, 2, 0.5, '#b07a44'); }
  };
  /* a boulder */
  Art.rock = function (ctx, tx, ty) {
    var X = tx * TS, Y = ty * TS;
    sandBase(ctx, tx, ty, mood());
    shadow(ctx, X + 8.5, Y + 13, 7, 2.5, 0.25);
    f(ctx, X + 2, Y + 5, 12, 8, '#8e8174'); f(ctx, X + 3, Y + 3.5, 9, 2, '#9d9083'); f(ctx, X + 1.5, Y + 7, 1, 5, '#8e8174');
    f(ctx, X + 3, Y + 4, 6, 1, '#c4b8a8'); f(ctx, X + 2.5, Y + 5, 1, 4, '#b3a696'); f(ctx, X + 4, Y + 5, 3, 1, '#ada090');
    f(ctx, X + 10, Y + 6, 3.5, 6.5, '#71655a'); f(ctx, X + 3, Y + 11.5, 11, 1.5, '#625649');
    f(ctx, X + 7, Y + 7, 0.5, 3, '#6a5e52'); f(ctx, X + 7.5, Y + 9.5, 2, 0.5, '#6a5e52');
  };
  Art.dune = function (ctx, tx, ty) {
    var X = tx * TS, Y = ty * TS, m = mood();
    sandBase(ctx, tx, ty, m);
    ctx.fillStyle = m.l; ctx.beginPath(); ctx.ellipse(X + 7, Y + 9, 8, 5, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = m.d; ctx.beginPath(); ctx.ellipse(X + 9, Y + 10, 7, 4, 0, -0.2, Math.PI * 0.6); ctx.fill();
    f(ctx, X + 2, Y + 7, 6, 0.5, '#fbeccb');
  };

  /* ---------- decorations scattered on the ground (drawn once with the ground) ---------- */
  function flower(ctx, x, y, c) {
    x = snap(x); y = snap(y);
    q(ctx, x + 0.5, y + 1, '#5f8634'); q(ctx, x + 0.5, y + 1.5, '#4d702a');
    q(ctx, x, y + 0.5, c); q(ctx, x + 1, y + 0.5, c); q(ctx, x + 0.5, y, c); q(ctx, x + 0.5, y + 0.5, '#fff1a0');
  }
  function smallShrub(ctx, x, y) {
    x = snap(x); y = snap(y);
    shadow(ctx, x + 2, y + 3, 3, 1, 0.2);
    f(ctx, x, y, 4, 3, '#7a8f45'); f(ctx, x + 0.5, y - 1, 3, 1.5, '#91a854'); f(ctx, x + 1, y - 1.5, 1.5, 0.5, '#aec36a');
    q(ctx, x + 3, y + 1, '#5d7034'); q(ctx, x + 3.5, y + 2, '#4f6029'); q(ctx, x + 0.5, y + 0.5, '#a9bd68');
  }
  Art.decorate = function (ctx, area) {
    var T = OD.MapT, flowers = [], cols = ['#f2e15c', '#e86f6f', '#f7f3ea', '#c08be0', '#f2a24a'];
    for (var ty = 1; ty < area.h - 1; ty++) for (var tx = 1; tx < area.w - 1; tx++) {
      var t = area.get(tx, ty);
      if (t !== T.SAND && t !== T.GRASS) continue;
      var h = hash(tx, ty, 190), X = tx * TS, Y = ty * TS, village = area.id === 'village';
      if (village && h > 0.08) continue;
      if (t === T.GRASS || h < 0.07) { if (hash(tx, ty, 191) < 0.5) tuft(ctx, X + 3 + hash(tx, ty, 192) * 10, Y + 5 + hash(tx, ty, 193) * 8, 1.1); }
      else if (h < 0.11) smallShrub(ctx, X + 4 + hash(tx, ty, 194) * 7, Y + 6 + hash(tx, ty, 195) * 5);
      else if (h < 0.15) { pebble(ctx, X + 3 + hash(tx, ty, 196) * 8, Y + 4 + hash(tx, ty, 197) * 8, true); pebble(ctx, X + 6 + hash(tx, ty, 198) * 6, Y + 8 + hash(tx, ty, 199) * 5, false); }
      // v1.5: flowers bloom most in spring, some in winter, few in autumn, none in the summer heat
      var sid = season(), fl = { spring: [0.6, 0.26], winter: [0.35, 0.19], autumn: [0.12, 0.165], summer: [0, 0] }[sid] || [0.4, 0.2];
      if ((t === T.GRASS && h < fl[0]) || (h > 0.15 && h < fl[1] && !village)) {
        var n = 2 + Math.floor(hash(tx, ty, 200) * (sid === 'spring' ? 5 : 3)), c = cols[Math.floor(hash(tx, ty, 201) * cols.length)];
        for (var i = 0; i < n; i++) flower(ctx, X + 2 + hash(tx, ty, 202 + i) * 11, Y + 3 + hash(tx, ty, 206 + i) * 10, c);
        flowers.push({ x: X + 8, y: Y + 8 });
      }
      // autumn: a few fallen leaves
      if (sid === 'autumn' && hash(tx, ty, 230) < 0.22) for (var lf = 0; lf < 3; lf++) {
        var lx = snap(X + 2 + hash(tx, ty, 231 + lf) * 12), ly = snap(Y + 3 + hash(tx, ty, 235 + lf) * 11), lc = ['#c8782a', '#a8582a', '#d8a040'][lf % 3];
        f(ctx, lx, ly, 1, 0.5, lc); q(ctx, lx + 0.5, ly + 0.5, lc);
      }
    }
    area.flowers = flowers;
  };

  /* ---------- crops: 4 clear stages (0 seeds, 1 sprout, 2 growing, 3 ripe) ---------- */
  function leaf(g, x, y, c, cl) { f(g, x, y, 1.5, 1, c); q(g, x, y, cl); }
  var CROP = {
    mint: function (g, st) {
      if (st === 1) { f(g, 7.5, 9, 0.5, 4, '#3f8a3e'); leaf(g, 6, 9, '#5cb85c', '#8fdc84'); leaf(g, 8, 8, '#5cb85c', '#8fdc84'); return; }
      var n = st === 2 ? 5 : 11;
      for (var i = 0; i < n; i++) {
        var a = i / n * Math.PI * 2, r = st === 2 ? 2 : 3.5, x = 7.5 + Math.cos(a) * r, y = (st === 2 ? 9.5 : 8.5) + Math.sin(a) * r * 0.6;
        f(g, snap(x) - 0.5, snap(y), 2, 1.5, '#3c8f45'); f(g, snap(x) - 0.5, snap(y), 1.5, 0.5, '#6cc86e'); q(g, snap(x), snap(y) + 1, '#2c6e34');
      }
      f(g, 6.5, st === 2 ? 8.5 : 6.5, 2, 1.5, '#4fae55'); q(g, 7, st === 2 ? 8.5 : 6.5, '#9be890');
      if (st === 3) { q(g, 5, 5.5, '#c9a0dc'); q(g, 10, 5, '#c9a0dc'); q(g, 7.5, 4.5, '#d9b6ea'); }
    },
    tomato: function (g, st) {
      if (st === 1) { f(g, 7.5, 8, 0.5, 5, '#3e8a36'); leaf(g, 6, 9, '#5aa84a', '#86cf6a'); leaf(g, 8, 8, '#5aa84a', '#86cf6a'); return; }
      f(g, 11, 1, 0.5, 12, '#9a6a36'); q(g, 11, 1, '#c08a50');
      f(g, 7, st === 2 ? 5 : 2, 1, st === 2 ? 8 : 11, '#3e7f34');
      var ls = st === 2 ? [[5, 6], [8.5, 7], [5.5, 9], [8.5, 10]] : [[4.5, 3], [8.5, 4], [5, 6], [9, 7], [4.5, 9], [8.5, 10], [6.5, 1.5]];
      ls.forEach(function (l) { f(g, l[0], l[1], 2.5, 1.5, '#4e9a40'); f(g, l[0], l[1], 1.5, 0.5, '#7cc45e'); });
      if (st === 3) [[5, 4.5, 1], [9, 6], [5.5, 8], [9.5, 9.5]].forEach(function (p) { f(g, p[0], p[1], 2, 2, '#d83a2a'); q(g, p[0], p[1], '#ff9a7a'); q(g, p[0] + 1.5, p[1] + 1.5, '#9a2018'); q(g, p[0] + 0.5, p[1] - 0.5, '#3e7f34'); });
      else [[6, 7], [8.5, 9]].forEach(function (p) { f(g, p[0], p[1], 1, 1, '#9ccf5a'); });
    },
    watermelon: function (g, st) {
      if (st === 1) { f(g, 7.5, 9, 0.5, 3, '#3e8a36'); leaf(g, 6, 9, '#62b04e', '#8fd46a'); leaf(g, 8, 9.5, '#62b04e', '#8fd46a'); return; }
      [[2, 10], [4, 8], [9, 9], [11, 11], [6, 12]].slice(0, st === 2 ? 3 : 5).forEach(function (l) { f(g, l[0], l[1], 3, 2, '#4f9a40'); f(g, l[0], l[1], 2, 0.5, '#7cc45e'); f(g, l[0] + 0.5, l[1] + 1.5, 2, 0.5, '#336a2a'); });
      f(g, 1, 11.5, 13, 0.5, '#3e7f34');
      if (st === 2) { f(g, 7, 9.5, 2.5, 2, '#6fb24a'); q(g, 7, 9.5, '#a8de7a'); }
      if (st === 3) {
        g.fillStyle = '#2f7a2e'; g.beginPath(); g.ellipse(8, 9, 4.5, 3.2, 0, 0, Math.PI * 2); g.fill();
        for (var i = 0; i < 4; i++) f(g, 5 + i * 2, 6.5, 0.5, 5, '#1f5a22');
        f(g, 5, 7, 3, 0.5, '#7cc45e'); f(g, 5.5, 7.5, 1, 0.5, '#a8de7a');
        f(g, 4.5, 12, 8, 0.5, 'rgba(40,30,10,0.35)');
      }
    },
    okra: function (g, st) {
      if (st === 1) { f(g, 7.5, 8, 0.5, 5, '#3e8a36'); leaf(g, 5.5, 9, '#4e9a40', '#7cc45e'); leaf(g, 8.5, 8.5, '#4e9a40', '#7cc45e'); return; }
      f(g, 7.5, st === 2 ? 5 : 2, 1, st === 2 ? 8 : 11, '#4a7f30');
      [[4.5, 4], [9, 5], [4.5, 8], [9, 9]].slice(0, st === 2 ? 2 : 4).forEach(function (l) { f(g, l[0], l[1] + (st === 2 ? 3 : 0), 3, 2, '#4e9a40'); q(g, l[0], l[1] + (st === 2 ? 3 : 0), '#86cf6a'); });
      if (st === 3) { [[6, 6], [9, 7.5], [6.5, 9.5]].forEach(function (p) { f(g, p[0], p[1], 1, 2.5, '#8fd14f'); q(g, p[0], p[1], '#c8f08a'); }); q(g, 7.5, 1.5, '#f2e15c'); q(g, 8, 1.5, '#f2e15c'); }
    },
    alfalfa: function (g, st) {
      if (st === 1) { [6, 8, 9.5].forEach(function (x) { f(g, x, 10, 0.5, 3, '#5aa84a'); q(g, x, 10, '#9ad87a'); }); return; }
      var n = st === 2 ? 6 : 11;
      for (var i = 0; i < n; i++) { var x = 3 + (i * 7 % 11), h = st === 2 ? 4 : 7; f(g, x, 13 - h, 0.5, h, i % 2 ? '#5aa84a' : '#4a9a3e'); q(g, x - 0.5, 13 - h, '#8cd06a'); q(g, x + 0.5, 13 - h + 1, '#8cd06a'); }
      if (st === 3) [[4, 5], [7, 4], [10, 5.5], [5.5, 7]].forEach(function (p) { q(g, p[0], p[1], '#a98bd8'); q(g, p[0] + 0.5, p[1], '#8a6cc8'); });
    }
  };
  function genericCrop(g, st, look) {
    var lf = look.leaf || '#4f9a40', fr = look.fruit || '#d0a040';
    if (look.style === 'tree') {          // v1.5: fruit trees (mango, fig, pomegranate)
      if (st === 1) { f(g, 7.5, 7, 0.5, 6, '#7a5530'); leaf(g, 6, 7, lf, '#8fd46a'); leaf(g, 8, 6, lf, '#8fd46a'); return; }
      var r = st === 2 ? 4 : 6;
      f(g, 7, 12 - r, 1.5, r + 1, '#7a5530'); f(g, 7, 12 - r, 0.5, r + 1, '#9a7040');
      g.fillStyle = lf; g.beginPath(); g.arc(8, 12 - r - r * 0.6, r, 0, 7); g.fill();
      g.fillStyle = '#8fd46a'; g.beginPath(); g.arc(7, 11 - r - r * 0.8, r * 0.45, 0, 7); g.fill();
      if (st === 3) [[5, -1], [9, 0], [7, 2], [10, -3], [5.5, -4]].forEach(function (p) { f(g, p[0], 12 - r - r * 0.6 + p[1], 1.5, 1.5, fr); q(g, p[0], 12 - r - r * 0.6 + p[1], '#fff0c0'); });
      return;
    }
    if (st === 1) { f(g, 7.5, 9, 0.5, 4, lf); q(g, 7, 9, lf); q(g, 8, 8.5, lf); return; }
    if (look.style === 'vine') {
      [[2, 10], [5, 8], [9, 9], [11, 11]].slice(0, st === 2 ? 2 : 4).forEach(function (l) { f(g, l[0], l[1], 3, 2, lf); f(g, l[0], l[1], 2, 0.5, '#8fd46a'); });
      f(g, 1, 11.5, 13, 0.5, lf);
      if (st === 3) { f(g, 6, 9.5, 3.5, 2.5, fr); q(g, 6.5, 9.5, '#fff0c0'); f(g, 10, 10.5, 2.5, 2, fr); }
      return;
    }
    if (look.style === 'stake') {
      f(g, 11, 2, 0.5, 11, '#9a6a36');
      f(g, 7, st === 2 ? 5 : 3, 1, st === 2 ? 8 : 10, '#3e7f34');
      [[5, 5], [8.5, 6], [5, 8.5], [8.5, 10]].slice(0, st === 2 ? 2 : 4).forEach(function (l) { f(g, l[0], l[1] + (st === 2 ? 2 : 0), 2.5, 1.5, lf); });
      if (st === 3) [[5.5, 6.5], [9, 8], [6, 10.5]].forEach(function (p) { f(g, p[0], p[1], 1.5, 2.5, fr); q(g, p[0], p[1], '#fff0c0'); });
      return;
    }
    f(g, 5, st === 2 ? 8 : 5, 6, st === 2 ? 5 : 8, lf); f(g, 5, st === 2 ? 8 : 5, 6, 0.5, '#8fd46a');
    if (st === 3) [[5.5, 6], [8.5, 7.5], [6, 9.5]].forEach(function (p) { f(g, p[0], p[1], 1.5, 1.5, fr); });
  }
  Art.crop = function (ctx, type, stage, x, y, time) {
    if (type === 'dates' && stage >= 2) { Art.palm(ctx, x + 8, y + 15, stage === 2 ? 14 : 19, stage === 2 ? 0.75 : 0.95, stage >= 3 ? 'dates' : (season() === 'spring' ? 'flower' : false)); return; }
    var wl = OD.Weather && OD.Weather.wind ? OD.Weather.wind() : 0;      // stronger wind, more sway
    var sway = Math.sin((time || 0) * (1.4 + wl * 1.6) + x * 0.3 + y * 0.2) > (0.6 - wl * 0.35) ? 1 : 0;
    if (stage === 0) {
      var c0 = sprite('seed' + type, 16, 16, function (g) {
        f(g, 4, 9, 8, 2.5, 'rgba(60,35,20,0.35)'); f(g, 4.5, 8.5, 7, 1, '#a8774a');
        [[5, 9], [7.5, 9.5], [10, 9]].forEach(function (p) { q(g, p[0], p[1], '#3a2412'); });
        q(g, 7.5, 8.5, '#7cc04a');
      });
      put(ctx, c0, x, y); return;
    }
    var key = 'crop' + type + stage + sway;
    var c = sprite(key, 16, 16, function (g) {
      if (sway) g.translate(0.5, 0);
      if (type === 'dates') { f(g, 6.5, 11, 3, 2, '#7a5530'); [[-4, -3], [-2, -5], [1, -5], [3, -3]].forEach(function (d, i) { for (var k = 0; k < 4; k++) q(g, 8 + d[0] * k / 3, 11 + d[1] * k / 3, i % 2 ? '#5f9a3e' : '#7cb850'); }); return; }
      (CROP[type] || function (gg, st) { genericCrop(gg, st, (OD.CROPS[type] && OD.CROPS[type].look) || {}); })(g, stage);
    });
    put(ctx, c, x, y);
  };

  /* ---------- date palm: textured trunk, layered fronds that sway, date bunches ---------- */
  function frondPts(a, len, droop) {
    var pts = [];
    for (var i = 1; i <= 22; i++) { var k = i / 22; pts.push([Math.cos(a) * len * k, Math.sin(a) * len * k * 0.62 + droop * k * k * len]); }
    return pts;
  }
  function drawCrown(g, cx, cy, s, sway, fruit) {
    var angles = [-2.9, -2.5, -2.1, -1.75, -1.4, -1.05, -0.7, -0.3, 0.1, 3.3, -1.57, -2.3, -0.85];
    var cols = [['#2f6229', '#467e36', '#5f9a44'], ['#3f7a35', '#5f9a44', '#8cc25c']];
    // back fronds first (darker), then front fronds; each frond = a drooping spine with leaflets on both sides
    for (var layer = 0; layer < 2; layer++) {
      angles.forEach(function (a0, i) {
        if ((i % 2) !== layer) return;
        var a = a0 + sway * (0.6 + 0.4 * Math.sin(i)), len = (11 + (i % 3) * 1.5) * s, droop = 0.5 + (Math.abs(Math.cos(a)) * 0.4);
        var C = cols[layer], pts = frondPts(a, len, droop);
        var nx = -Math.sin(a), ny = Math.cos(a) * 0.62;          // across the frond
        pts.forEach(function (p, k) {
          var x = snap(cx + p[0]), y = snap(cy + p[1]), lw = k < 3 ? 0.6 : (k > 17 ? 1.4 : 2.6) * s;
          if (k % 2 === 0) for (var j = 1; j <= 5; j++) {
            var d = lw * j / 5, droopL = j * 0.25;
            q(g, snap(x + nx * d), snap(y + ny * d + droopL), j >= 4 ? C[0] : C[1]);
            q(g, snap(x - nx * d), snap(y - ny * d + droopL), j >= 4 ? C[1] : C[2]);
          }
          q(g, x, y, C[0]); q(g, x, y - 0.5, C[2]);
        });
      });
      if (layer === 0 && fruit === 'flower') {     // spring: cream flower spathes waiting for pollination
        [[-2, 1], [2, 1.5], [0, 2]].forEach(function (d) { var bx = snap(cx + d[0] * s), by = snap(cy + d[1] * s); f(g, bx - 0.5, by, 1.5, 2.5, '#efe2b0'); q(g, bx, by + 2.5, '#d8c890'); q(g, bx - 0.5, by, '#fff6d8'); });
      } else if (layer === 0 && fruit) {
        [[-2.5, 1.5], [2, 2]].forEach(function (d) {
          var bx = snap(cx + d[0] * s), by = snap(cy + d[1] * s);
          f(g, bx - 1, by, 2.5, 3, '#a4561e'); f(g, bx - 1.5, by + 1, 3.5, 2, '#c4702a');
          q(g, bx - 1, by + 0.5, '#e8a24a'); q(g, bx, by + 1.5, '#e8a24a'); q(g, bx + 1, by + 2.5, '#7a3a12'); q(g, bx - 1.5, by + 2.5, '#d48a3a');
        });
      }
    }
    f(g, cx - 1, cy - 1, 2.5, 2, '#6e5a2e'); q(g, cx - 0.5, cy - 1, '#9a8040');
  }
  Art.palm = function (ctx, cx, by, trunkH, s, fruit) {
    s = s || 1; trunkH = trunkH || 22;
    // v1.5: the wind (calm / breeze / strong) sets how fast and how far the fronds sway
    var wl = OD.Weather && OD.Weather.wind ? OD.Weather.wind() : 0;
    var t = now(), frame = ((Math.floor(t * (2.2 + wl * 2.4) + cx * 0.37 + by * 0.11) % 8) + 8) % 8;
    var sway = Math.sin(frame / 8 * Math.PI * 2) * (0.035 + wl * 0.05) + (wl === 2 ? 0.05 : 0);
    var W = 42 * s + 4, H = trunkH + 17 * s + 6, key = 'palm' + trunkH + '_' + s + '_' + (fruit || 0) + '_' + frame + '_w' + wl;
    var c = sprite(key, W, H, function (g) {
      var bx = W / 2, top = H - trunkH - 1, lean = 1.5 * s;
      // trunk with diamond leaf-base texture, slight lean
      for (var y = 0; y < trunkH; y += 1) {
        var k = y / trunkH, x = snap(bx + lean * k * k - 1.25 * s), w = snap(2.5 * s + (1 - k) * 0.8);
        f(g, x, H - 1 - y - 1, w, 1, (Math.floor(y / 1.5) % 2) ? '#8a6436' : '#7a5530');
        q(g, x, H - 1 - y - 1, '#b08550');
        q(g, snap(x + w - 0.5), H - 1 - y - 1, '#5a3d20');
        if (y % 3 === 0) { f(g, x + 0.5, H - 1 - y - 1, w - 1, 0.5, '#9c7442'); }
      }
      drawCrown(g, snap(bx + lean), top, s, sway, fruit);
    });
    shadow(ctx, cx + 1, by - 0.5, 4 * s, 1.5 * s, 0.24);
    ctx.fillStyle = 'rgba(70,40,20,0.12)'; ctx.beginPath(); ctx.ellipse(cx + 5 * s, by - 1, 9 * s, 2.5 * s, 0, 0, Math.PI * 2); ctx.fill();
    put(ctx, c, cx - W / 2, by - H);
  };

  /* ---------- the ghaf tree: gnarled trunk, wide feathery canopy ---------- */
  Art.ghaf = function (ctx, tx, ty) {
    var wl = OD.Weather && OD.Weather.wind ? OD.Weather.wind() : 0;
    var cx = tx * TS + 8, by = ty * TS + 15, t = now(), frame = Math.floor(t * (1 + wl * 1.6) + tx) % 2;
    var c = sprite('ghaf' + frame, 56, 44, function (g) {
      f(g, 25, 26, 4, 17, '#6e4a2a'); f(g, 25, 26, 1, 17, '#9a6c40'); f(g, 28, 28, 1, 15, '#4a3018');
      f(g, 22, 30, 4, 1.5, '#6e4a2a'); f(g, 29, 31, 5, 1.5, '#6e4a2a'); f(g, 21, 28, 1.5, 3, '#6e4a2a'); f(g, 33, 29, 1.5, 3, '#6e4a2a');
      f(g, 24, 41.5, 7, 1.5, '#5a3a1e');
      var blobs = 46;
      for (var i = 0; i < blobs; i++) {
        var a = hash(i, 3, 300) * Math.PI * 2, r = Math.sqrt(hash(i, 4, 301)), x = 28 + Math.cos(a) * r * 24, y = 17 + Math.sin(a) * r * 12 + (frame && i % 3 === 0 ? 0.5 : 0);
        var shade = y > 19 || x > 34 ? 1 : (y < 13 && x < 26 ? 2 : 0);
        var C = [['#5d8a3a', '#7aa84c'], ['#466e2c', '#5d8a3a'], ['#86b45a', '#a6cc72']][shade];
        f(g, snap(x) - 2, snap(y) - 1, 4, 2.5, C[0]); f(g, snap(x) - 1.5, snap(y) - 1.5, 3, 1, C[1]);
        q(g, snap(x) + 1.5, snap(y) + 1, '#3a5a24');
      }
      for (var j = 0; j < 14; j++) q(g, snap(8 + hash(j, 5, 302) * 40), snap(8 + hash(j, 6, 303) * 16), '#c8df8a');
    });
    shadow(ctx, cx + 3, by - 1, 22, 6, 0.22);
    put(ctx, c, cx - 28, by - 44);
  };

  /* ---------- Uncle Saeed's house: mud brick, arches, wooden door, windows, pots, chimney ---------- */
  Art.house = function (ctx, X, Y) {
    var c = sprite('house', 52, 44, function (g) {
      var ox = 2, oy = 10;      // the 48 x 32 footprint starts here inside the sprite
      // walls
      f(g, ox, oy + 2, 48, 30, '#c99a63');
      for (var r = 0; r < 7; r++) for (var b = 0; b < 9; b++) {
        var bx = ox + b * 6 - (r % 2) * 3, by = oy + 3 + r * 4;
        if (bx < ox || bx > ox + 44) continue;
        f(g, bx + 0.5, by, 5, 3.5, ['#cfa06a', '#c7985f', '#d4a873'][Math.floor(hash(b, r, 310) * 3)]); f(g, bx + 0.5, by, 5, 0.5, '#e0b884');
      }
      f(g, ox + 44, oy + 2, 4, 30, 'rgba(90,55,25,0.25)');
      // parapet with crenels
      f(g, ox - 1, oy - 1, 50, 4, '#d8ae76'); f(g, ox - 1, oy - 1, 50, 1, '#ecc995'); f(g, ox - 1, oy + 2.5, 50, 0.5, '#9c7044');
      for (var k = 0; k < 7; k++) { f(g, ox + k * 7.5, oy - 4, 4, 3, '#d8ae76'); f(g, ox + k * 7.5, oy - 4, 4, 0.5, '#f0d0a0'); f(g, ox + k * 7.5 + 3.5, oy - 4, 0.5, 3, '#a87c4c'); }
      // chimney (a little clay oven pipe on the roof)
      f(g, ox + 37, oy - 9, 5, 8, '#b07a4a'); f(g, ox + 37, oy - 9, 1, 8, '#cf9a66'); f(g, ox + 36.5, oy - 10, 6, 1.5, '#8e5a32'); f(g, ox + 38, oy - 10, 3, 1, '#2a1a10');
      // arched door with wooden planks and studs
      f(g, ox + 19, oy + 14, 10, 18, '#7a4a26');
      g.fillStyle = '#7a4a26'; g.beginPath(); g.arc(ox + 24, oy + 14, 5, Math.PI, 0); g.fill();
      for (var p = 0; p < 4; p++) f(g, ox + 19.5 + p * 2.5, oy + 13, 0.5, 19, '#5e3418');
      f(g, ox + 19, oy + 20, 10, 0.5, '#5e3418'); f(g, ox + 19, oy + 26, 10, 0.5, '#5e3418');
      [[21, 17], [27, 17], [21, 23], [27, 23], [21, 29], [27, 29]].forEach(function (s) { q(g, ox + s[0], oy + s[1], '#e0c070'); });
      q(g, ox + 26.5, oy + 22, '#f0d890');
      g.strokeStyle = '#e0b884'; g.lineWidth = 1; g.beginPath(); g.arc(ox + 24, oy + 14, 6, Math.PI, 0); g.stroke();
      f(g, ox + 17.5, oy + 14, 1, 18, '#e0b884'); f(g, ox + 29.5, oy + 14, 1, 18, '#a87c4c');
      // small windows with wooden shutters
      [[6, 13], [37, 13]].forEach(function (w) {
        f(g, ox + w[0], oy + w[1], 6, 6, '#3a2414'); f(g, ox + w[0] + 1, oy + w[1] + 1, 4, 4, '#1e140c');
        f(g, ox + w[0] - 1.5, oy + w[1], 1.5, 6, '#2a8c8a'); f(g, ox + w[0] + 6, oy + w[1], 1.5, 6, '#2a8c8a');
        f(g, ox + w[0], oy + w[1] + 2.5, 6, 0.5, '#5a3a20'); f(g, ox + w[0] + 2.5, oy + w[1], 0.5, 6, '#5a3a20');
        f(g, ox + w[0] - 1, oy + w[1] - 1, 8, 1, '#e8c592');
      });
      // vents (badgir-like slits) and wooden beam ends
      for (var v = 0; v < 6; v++) f(g, ox + 3 + v * 8, oy + 4, 1.5, 1, '#6e4a28');
      // clay pots by the door
      [[33, 27, 4], [38, 28, 3]].forEach(function (pt) {
        g.fillStyle = 'rgba(70,40,20,0.3)'; g.beginPath(); g.ellipse(ox + pt[0] + pt[2] / 2 + 0.5, oy + pt[1] + pt[2] + 0.5, pt[2] * 0.7, 1, 0, 0, 7); g.fill();
        g.fillStyle = '#b5652e'; g.beginPath(); g.ellipse(ox + pt[0] + pt[2] / 2, oy + pt[1] + pt[2] / 2, pt[2] / 2 + 0.5, pt[2] / 2 + 0.5, 0, 0, 7); g.fill();
        f(g, ox + pt[0] + 0.5, oy + pt[1] - 1, pt[2] - 1, 1, '#8e4a20'); q(g, ox + pt[0] + 0.5, oy + pt[1] + 0.5, '#e09060');
      });
      f(g, ox, oy + 31, 48, 1, 'rgba(70,40,20,0.35)');
    });
    f(ctx, X + 46, Y + 6, 4, 26, 'rgba(70,40,20,0.15)');
    shadow(ctx, X + 26, Y + 31.5, 26, 3, 0.18);
    put(ctx, c, X - 2, Y - 10);
  };
  Art.chimneyAt = function (o) { return { x: o.x * TS + 39.5, y: o.y * TS - 11 }; };

  /* ---------- the stone well with a wooden frame, rope and bucket ---------- */
  Art.well = function (ctx, tx, ty) {
    var X = tx * TS, Y = ty * TS;
    var c = sprite('well', 18, 26, function (g) {
      var by = 25;
      f(g, 2, by - 9, 14, 8, '#8e8478'); f(g, 1.5, by - 10, 15, 2.5, '#b2a898');
      g.fillStyle = '#1e3240'; g.beginPath(); g.ellipse(9, by - 9, 5.5, 1.5, 0, 0, 7); g.fill();
      q(g, 7, by - 9.5, '#4f8aa8'); q(g, 9.5, by - 9, '#4f8aa8');
      for (var r = 0; r < 3; r++) for (var b = 0; b < 4; b++) { var sx = 2.5 + b * 3.5 + (r % 2) * 1.5; if (sx > 14) continue; f(g, sx, by - 7.5 + r * 2.2, 3, 1.8, ['#a29888', '#968c7c', '#aca292'][(b + r) % 3]); f(g, sx, by - 7.5 + r * 2.2, 3, 0.5, '#c4bba9'); }
      f(g, 14.5, by - 9, 1.5, 8, 'rgba(50,40,30,0.35)');
      // frame
      f(g, 2, 2, 1.5, by - 11, '#7a5530'); f(g, 14.5, 2, 1.5, by - 11, '#5e3e22'); f(g, 1, 1.5, 16, 1.5, '#8a6236'); f(g, 1, 1.5, 16, 0.5, '#b08050');
      f(g, 8, 3, 2, 1.5, '#5e3e22');
      f(g, 8.75, 4.5, 0.5, 8, '#d8c49a');
      f(g, 7.5, 12, 3, 2.5, '#7a5530'); f(g, 7.5, 12, 3, 0.5, '#a07040'); f(g, 7.5, 12.5, 3, 0.5, '#4a3018');
    });
    shadow(ctx, X + 9, Y + 15, 8, 2.2, 0.22);
    put(ctx, c, X - 1, Y - 10);
  };

  /* ---------- souq stall: striped awning, baskets of goods, Uncle Saeed behind the counter ---------- */
  Art.stall = function (ctx, X, Y, time) {
    var wl = OD.Weather && OD.Weather.wind ? OD.Weather.wind() : 0;
    var t = time || 0, flap = Math.sin(t * (1.6 + wl * 2.4)) > (0.3 - wl * 0.3) ? 1 : 0;      // the awning flaps more in the wind
    var back = sprite('stallBack', 52, 46, function (g) {
      f(g, 3, 6, 2, 38, '#6e4a28'); f(g, 47, 6, 2, 38, '#5a3a1e'); f(g, 3, 6, 0.5, 38, '#9a6c40');
      f(g, 5, 12, 42, 20, 'rgba(60,35,15,0.25)');
      // shelves behind with jars
      f(g, 6, 16, 40, 1, '#7a5530');
      for (var j = 0; j < 7; j++) { f(g, 8 + j * 5.5, 13, 3, 3, ['#c4702a', '#2a8c8a', '#b5652e', '#d9a441'][j % 4]); q(g, 8 + j * 5.5, 13, '#f0d8a0'); }
    });
    var front = sprite('stallFront', 52, 46, function (g) {
      // counter of planks
      f(g, 4, 30, 44, 14, '#9a6a3a');
      for (var p = 0; p < 4; p++) f(g, 4, 31.5 + p * 3, 44, 0.5, '#7a4e28');
      f(g, 4, 30, 44, 1, '#c08a50'); f(g, 4, 43, 44, 1, '#5a3a1e');
      // baskets with goods
      [[7, '#d83a2a', '#ff9a7a'], [17, '#5cb85c', '#9be890'], [27, '#a4561e', '#e8a24a'], [37, '#d9a441', '#f2d27a']].forEach(function (b) {
        f(g, b[0], 26, 8, 4.5, '#b88a4a'); f(g, b[0], 26, 8, 0.5, '#d8b070');
        for (var w = 0; w < 4; w++) f(g, b[0] + w * 2, 27, 0.5, 3.5, '#8e6430');
        for (var k = 0; k < 7; k++) { var gx = b[0] + 0.5 + (k % 4) * 1.8, gy = 24 + Math.floor(k / 4) * 1.2; f(g, gx, gy, 1.5, 1.5, b[1]); q(g, gx, gy, b[2]); }
      });
      // lantern
      f(g, 5.5, 14, 0.5, 4, '#3a2a1a'); f(g, 4.5, 18, 2.5, 3, '#e8b040'); f(g, 4.5, 18, 2.5, 0.5, '#5a3a1e'); q(g, 5.5, 19, '#fff0b0');
    });
    var awn = sprite('stallAwning' + flap, 52, 46, function (g) {
      for (var i = 0; i < 12; i++) {
        var x = 1 + i * 4.2;
        f(g, x, 3, 4.2, 9, i % 2 ? '#f3e6c8' : '#b8322a');
        f(g, x, 3, 4.2, 1, i % 2 ? '#ffffff' : '#d8524a');
        // scalloped edge
        g.fillStyle = i % 2 ? '#f3e6c8' : '#b8322a'; g.beginPath(); g.arc(x + 2.1, 12 + flap * 0.5, 2.1, 0, Math.PI); g.fill();
      }
      f(g, 1, 11, 50, 0.5, 'rgba(60,20,10,0.35)');
      f(g, 0, 2, 52, 1.5, '#6e4a28');
    });
    shadow(ctx, X + 26, Y + 31, 25, 3, 0.2);
    put(ctx, back, X - 2, Y - 14);
    // Uncle Saeed behind the counter — only while his day says he is at work (v1.4)
    var gs = OD.Game && OD.Game.state, sp = OD.World && OD.World.where('saeed');
    var atWork = !gs || !gs.world || OD.Game.mode !== 'play' || (sp && sp.area === 'village' && sp.act === 'work' && !sp.visible);
    if (OD.Art.human && atWork) OD.Art.human(ctx, X + 24, Y + 21, 'saeed', 'down', -1, null, t);
    put(ctx, front, X - 2, Y - 14);
    put(ctx, awn, X - 2, Y - 14);
  };

  /* ---------- the tent: dark goat-hair cloth with a Sadu band, ropes and pegs ---------- */
  Art.tent = function (ctx, X, Y, time) {
    var c = sprite('tent', 40, 40, function (g) {
      var ox = 4, oy = 8;
      // ropes and pegs
      g.strokeStyle = '#c8b089'; g.lineWidth = 0.5;
      g.beginPath(); g.moveTo(ox + 1, oy + 8); g.lineTo(ox - 3, oy + 30); g.moveTo(ox + 31, oy + 8); g.lineTo(ox + 35, oy + 30); g.stroke();
      f(g, ox - 3.5, oy + 29.5, 1.5, 1.5, '#6e4a28'); f(g, ox + 34.5, oy + 29.5, 1.5, 1.5, '#6e4a28');
      // tent roof
      g.fillStyle = '#3a2c24'; g.beginPath(); g.moveTo(ox - 1, oy + 12); g.lineTo(ox + 5, oy - 2); g.lineTo(ox + 27, oy - 2); g.lineTo(ox + 33, oy + 12); g.closePath(); g.fill();
      for (var s = 0; s < 8; s++) f(g, ox + 3 + s * 3.6, oy - 1, 0.5, 13, '#2a2018');
      f(g, ox + 5, oy - 2, 22, 1, '#56443a');
      // sadu band
      f(g, ox, oy + 9, 32, 3.5, '#efe6d4');
      for (var k = 0; k < 16; k++) {
        var bx = ox + k * 2;
        f(g, bx, oy + 9.5, 1, 1, k % 2 ? '#b8322a' : '#1e1a18'); f(g, bx + 1, oy + 10.5, 1, 1, k % 2 ? '#1e1a18' : '#b8322a');
        q(g, bx + 0.5, oy + 11.5, '#d9a441');
      }
      f(g, ox, oy + 12.5, 32, 0.5, '#1e1a18');
      // walls with the open front
      f(g, ox, oy + 13, 32, 17, '#4a382e');
      for (var w = 0; w < 8; w++) f(g, ox + w * 4, oy + 13, 0.5, 17, '#3a2c24');
      f(g, ox + 9, oy + 15, 14, 15, '#1e1612');
      f(g, ox + 10, oy + 25, 12, 5, '#a8322a'); for (var r = 0; r < 6; r++) f(g, ox + 10.5 + r * 2, oy + 26, 1, 3, r % 2 ? '#d9a441' : '#efe6d4');
      f(g, ox + 11, oy + 21, 4, 3, '#2a8c8a'); f(g, ox + 17, oy + 21, 4, 3, '#d9a441');
      g.fillStyle = '#5a463a'; g.beginPath(); g.moveTo(ox + 9, oy + 13); g.lineTo(ox + 6, oy + 24); g.lineTo(ox + 9, oy + 24); g.fill();
      g.beginPath(); g.moveTo(ox + 23, oy + 13); g.lineTo(ox + 26, oy + 24); g.lineTo(ox + 23, oy + 24); g.fill();
      f(g, ox + 15.5, oy - 4, 1, 3, '#6e4a28');
      // lantern by the door
      f(g, ox + 26.5, oy + 15, 2, 2.5, '#e8b040'); q(g, ox + 27, oy + 15.5, '#fff0b0'); f(g, ox + 26.5, oy + 14.5, 2, 0.5, '#3a2a1a');
    });
    shadow(ctx, X + 17, Y + 30.5, 18, 3, 0.22);
    put(ctx, c, X - 4, Y - 8);
  };

  /* ---------- the camel shelter: areesh roof on wooden posts, hay inside ---------- */
  Art.shelter = function (ctx, X, Y) {
    var c = sprite('shelter', 52, 42, function (g) {
      var ox = 2, oy = 8;
      f(g, ox + 1, oy + 8, 46, 24, 'rgba(70,45,20,0.22)');
      // hay
      f(g, ox + 3, oy + 24, 12, 6, '#d8b860'); for (var h = 0; h < 10; h++) q(g, ox + 3.5 + h * 1.1, oy + 23.5 + (h % 3) * 0.5, '#f0d880');
      f(g, ox + 3, oy + 29.5, 12, 0.5, '#a88838');
      // posts
      [[1, '#7a5530'], [23, '#6e4a28'], [45, '#5a3a1e']].forEach(function (p) { f(g, ox + p[0], oy + 2, 2, 30, p[1]); f(g, ox + p[0], oy + 2, 0.5, 30, '#a07444'); });
      // roof of palm fronds, slightly sloped
      f(g, ox - 2, oy - 2, 52, 9, '#c8a25a');
      for (var i = 0; i < 52; i++) { var x = ox - 2 + i, c2 = ['#d8b56e', '#b88f4a', '#cfa75e', '#a98242'][i % 4]; f(g, x, oy - 2 - (i % 3) * 0.5, 1, 9.5, c2); q(g, x, oy - 2 - (i % 3) * 0.5, '#efd396'); }
      f(g, ox - 2, oy + 2, 52, 1, '#7a5530'); f(g, ox - 2, oy + 7, 52, 1, '#5e3e22');
      for (var j = 0; j < 26; j++) q(g, ox - 2 + j * 2, oy + 8 + (j % 2) * 0.5, '#a98242');
    });
    shadow(ctx, X + 26, Y + 32, 26, 3, 0.18);
    put(ctx, c, X - 2, Y - 8);
  };

  /* things to clear on new land: rocks, weeds, drifted sand */
  Art.debris = function (ctx, tx, ty, kind) {
    var X = tx * TS, Y = ty * TS, v = Math.floor(hash(tx, ty, 330) * 3);
    var c = sprite('deb' + kind + v, 16, 16, function (g) {
      if (kind === 'rock') {
        g.fillStyle = 'rgba(70,40,20,0.28)'; g.beginPath(); g.ellipse(9, 12.5, 6, 1.8, 0, 0, 7); g.fill();
        var w = 8 + v, x = 8 - w / 2;
        f(g, x, 6, w, 6, '#8f8376'); f(g, x + 1, 5, w - 2, 1.5, '#a39789'); f(g, x + 1, 5, w - 3, 0.5, '#cdc2b2'); f(g, x, 6.5, 1, 4, '#b2a698');
        f(g, x + w - 2, 7, 2, 5, '#6e6256'); f(g, x + 1, 11, w - 1, 1, '#5e5348'); q(g, x + 3, 8, '#6e6256'); q(g, x + 3.5, 8.5, '#6e6256');
        if (v === 2) { f(g, 2, 10, 3, 2, '#9a8e80'); q(g, 2, 10, '#c4b8a8'); }
      } else if (kind === 'weed') {
        for (var i = 0; i < 6 + v; i++) {
          var bx = 3 + (i * 5 % 10), h = 4 + (i * 3 % 5);
          f(g, bx, 13 - h, 0.5, h, i % 2 ? '#6a8f2a' : '#7ea23a'); q(g, bx - 0.5, 13 - h + 1, '#9cbf4a'); q(g, bx + 0.5, 13 - h + 2, '#557a22');
          if (i % 3 === 0) { q(g, bx, 12 - h, '#d8c870'); q(g, bx + 0.5, 12.5 - h, '#c4b45a'); }
        }
        f(g, 2.5, 12.5, 11, 0.5, 'rgba(60,70,20,0.35)');
      } else {
        g.fillStyle = '#e4c58c'; g.beginPath(); g.ellipse(8, 10, 6.5, 3.5, 0, 0, 7); g.fill();
        f(g, 3, 8, 8, 0.5, '#f4e0b4'); f(g, 5, 11.5, 8, 0.5, '#c8a46c'); q(g, 6, 9, '#f8ead0');
      }
    });
    put(ctx, c, X, Y);
  };

  /* soft shadows under the other buildings too */
  function withShadow(name, w, h) {
    var old = Art[name];
    if (!old) return;
    Art[name] = function (ctx, X, Y, t) { shadow(ctx, X + w / 2, Y + h - 0.5, w / 2, 3, 0.18); return old.apply(this, arguments); };
  }
  withShadow('storehouse', 32, 32); withShadow('teaStand', 32, 16); withShadow('forge', 32, 16); withShadow('keeperHouse', 48, 32);
  ['trough', 'feeder', 'board', 'toolbox', 'shrub', 'pots', 'turnBoard', 'sign'].forEach(function (name) {
    var old = Art[name];
    if (!old) return;
    Art[name] = function (ctx, tx, ty) { shadow(ctx, tx * TS + 8.5, ty * TS + 14.5, 6, 1.6, 0.18); return old.apply(this, arguments); };
  });
})(window.OD);
