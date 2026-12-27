/* Oasis Days — v3.5 "Depth": richer and cleaner pictures (only pictures: no rule, size or save changes).
 *   SHADOWS      everything that stands throws its own shape on the ground, down and to the right (the
 *                light comes from the top-left): long in the morning and evening, short at noon, soft
 *                under clouds, faint in the moonlight
 *   EDGES        a thin warm light on the top-left edge of everything that stands, so it lifts off the ground
 *   REFLECTIONS  what stands by the water shows in it
 *   GROUND       fences, walls and hills shade the ground beside them; the sand has soft relief
 * Settings > "Rich light and shadows" turns the moving part off; a slow device steps down by itself. */
(function (OD) {
  'use strict';
  var TS = OD.TILE, Art = OD.Art, AO = OD.ArtOasis;
  var D = OD.Depth = { slow: 0, frames: 0, passes: 0 };
  function layer(name, w, h) {
    var c = D[name] || (D[name] = document.createElement('canvas')); c.id = name;      // the small round shadows know these names (Art.softShadow)
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    var g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
    return g;
  }
  /* 2 = everything, 1 = shadows only, 0 = the plain picture */
  D.level = function () {
    if (OD.Audio && OD.Audio.settings && OD.Audio.settings.rich === false) return 0;
    return Math.max(0, 2 - D.slow);
  };
  /* the sun: how far a shadow runs per pixel of height (x right, y down) and how dark it is */
  D.sun = function (minute, weather) {
    var far = Math.min(1, Math.abs(minute / 60 - 12.5) / 6), len = 0.55 + 0.95 * Math.pow(far, 1.6);
    var night = OD.Life && OD.Life.night ? OD.Life.night(minute) : OD.Render.darkness(minute) / 0.65, cover = 0;
    try { cover = Math.min(1, OD.Weather.cover(weather)); } catch (e) {}
    return { x: 0.5 * len, y: 0.16 + 0.12 * len, a: 0.46 * (1 - cover * 0.75) * (1 - night) + 0.2 * night * (1 - cover), night: night, cover: cover };
  };
  /* a slow device: first without edges and reflections, then without shadows */
  var last = 0, sum = 0, n = 0, calm = 0; D.drops = 0;
  D.watch = function (now) {
    var dt = now - last; last = now;
    if (dt <= 0 || dt > 250 || OD.isSelfTest) return;                // the page was hidden: not a slow frame
    sum += dt; if (++n < 150) return;
    if (sum / n > 30 && D.slow < 2) { D.slow++; calm = 0; D.drops++; }
    else if (D.slow && sum / n < 19 && ++calm >= 8 && D.drops < 4) { D.slow--; calm = 0; }      // it was only a busy moment: after about 20 s of quick frames it comes back (not for ever to and fro)
    sum = 0; n = 0;
  };

  /* the layer the standing things are drawn on first; null = draw them straight on the picture */
  D.begin = function (ctx) {
    if (!ctx.canvas || ctx.canvas.id !== 'view') return null;
    if (!D.level()) { if (D.graded) { ctx.canvas.style.filter = ''; D.graded = false; } return null; }
    if (!D.graded) { ctx.canvas.style.filter = 'saturate(1.12) contrast(1.06)'; D.graded = true; }      // clearer colours
    D.frames++; D.watch(performance.now());
    var g = layer('stand', ctx.canvas.width, ctx.canvas.height);
    g.setTransform(ctx.getTransform()); g.imageSmoothingEnabled = false;
    return g;
  };
  function tint(g, c, colour) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = colour; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; }
  function stamp(ctx, c, alpha, smooth) {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = !!smooth;
    ctx.drawImage(c, 0, 0, c.width, c.height, 0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore();
  }
  /* where the water is (one pixel per world pixel) */
  var masks = {};
  function waterMask(area) {
    // the dry channel fills and the broken falaj is repaired while you play: a new picture then
    var st = OD.Game.state, sig = Math.floor(area.flow || 0) + JSON.stringify(st && st.falaj ? st.falaj.repaired : 0);
    if (masks[area.id] && masks[area.id].sig === sig) return masks[area.id];
    var c = document.createElement('canvas'), T = OD.MapT, rows = {}; c.width = area.w * TS; c.height = area.h * TS;
    var g = c.getContext('2d');
    for (var y = 0; y < area.h; y++) for (var x = 0; x < area.w; x++) if (area.get(x, y) === T.WATER || area.get(x, y) === T.SEA) { g.fillRect(x * TS, y * TS, TS, TS); rows[y] = true; }
    if (area.spring) { var s = area.spring; g.beginPath(); g.ellipse((s.x + s.w / 2) * TS, (s.y + s.h / 2) * TS, s.w * TS / 2 - 4, s.h * TS / 2 - 4, 0, 0, Math.PI * 2); g.fill(); for (var r = 0; r < s.h; r++) rows[s.y + r] = true; }
    return (masks[area.id] = { sig: sig, c: c, rows: rows, any: Object.keys(rows).length > 0 });
  }
  /* sprites: [{y: foot line, f: draw}], already sorted; use(c) makes their drawings go to canvas c.
     Shadows and reflections are drawn in half size and take turns, one of them per frame: quick, and the edges come out soft */
  D.paint = function (ctx, L, sprites, use, area, game, t) {
    try { paint(ctx, L, sprites, use, area, game, t); } finally { use(ctx); L.canvas.id = 'stand'; D.passes++; }
  };
  function paint(ctx, L, sprites, use, area, game, t) {
    var stand = L.canvas, W = stand.width, H = stand.height, m = L.getTransform(), level = D.level(), i;
    var w2 = Math.ceil(W / 2), h2 = Math.ceil(H / 2);
    var minute = game.mode === 'play' && game.state ? game.state.minute : OD.Render.titleMinute, sun = D.sun(minute, game.state && game.mode === 'play' ? game.state.weather : 'sunny');
    function clear(w, h) { L.save(); L.setTransform(1, 0, 0, 1, 0, 0); L.clearRect(0, 0, w, h); L.restore(); }
    /* draws into the corner of the same canvas (some things keep drawing on the canvas they were given), then keeps a copy */
    function small(name, draw) {
      clear(w2 + 1, h2 + 1); L.save(); L.setTransform(m.a / 2, 0, 0, m.d / 2, m.e / 2, m.f / 2);
      L.beginPath(); L.rect(-m.e / m.a, -m.f / m.d, W / m.a, H / m.d); L.clip();
      draw(); L.restore();
      var g = layer(name, w2, h2); g.drawImage(stand, 0, 0, w2, h2, 0, 0, w2, h2);
      D[name + 'At'] = { x: m.e, y: m.f, a: m.a, area: area.id, n: D.passes };
    }
    /* due: its turn, or the kept copy belongs to another place, size or moment */
    function due(name, turn) { var k = D[name + 'At']; return !k || k.area !== area.id || k.a !== m.a || D.passes - k.n > 2 || Math.abs(k.x - m.e) + Math.abs(k.y - m.f) > 60 || D[name].width !== w2 || D[name].height !== h2 || D.passes % 2 === turn; }
    function lay(name, alpha) {
      var k = D[name + 'At']; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = true;
      ctx.drawImage(D[name], m.e - k.x, m.f - k.y, w2 * 2, h2 * 2); ctx.restore();
    }
    stamp(ctx, stand, 1);                                             // what was drawn flat on the ground while collecting
    use(L);
    // 1) reflections: the picture upside down under its foot line, only where there is water
    var mask = level > 1 ? waterMask(area) : null;
    if (mask && mask.any) {
      if (due('mirror', 0)) small('mirror', function () {
        sprites.forEach(function (sp) {
          if (sp.low || !mask.rows[Math.floor(sp.y / TS)] && !mask.rows[Math.floor((sp.y + 6) / TS)]) return;      // only what stands at the edge of the water (or in it)
          L.save(); L.beginPath(); L.rect(-1e4, sp.y, 2e4, 22); L.clip();      // only near the foot: a house far from the bank does not reach the water
          L.transform(1, 0, 0, -1, Math.sin(t * 1.7 + sp.y) * 0.5, 2 * sp.y + 2); sp.f(); L.restore();
        });
        L.globalCompositeOperation = 'destination-in'; L.drawImage(mask.c, 0, 0);
      });
      lay('mirror', 0.3 * (1 - sun.night * 0.5));
    }
    // 2) shadows: every shape laid on the ground away from the sun; one flat colour, so crossings are not darker
    if (sun.a > 0.015) {
      if (due('cast', 1)) {
        stand.id = 'half';                                            // the small round shadows stay out (Art.softShadow)
        small('cast', function () {
          sprites.forEach(function (sp) { if (sp.low) return; L.save(); L.transform(1, 0, -sun.x, -sun.y, sun.x * sp.y, sp.y * (1 + sun.y)); sp.f(); L.restore(); });
        });
        stand.id = 'stand';
        tint(D.cast.getContext('2d'), D.cast, sun.night > 0.5 ? '#0c1030' : '#4a2a3a');
      }
      lay('cast', sun.a);
    }
    // 3) the things themselves, with a thin light on the edge that looks at the sun (or the moon)
    clear(W, H);
    for (i = 0; i < sprites.length; i++) sprites[i].f();
    stamp(ctx, stand, 1);
    if (level > 1) {
      var px = Math.max(1, Math.round(m.a / 2)), e = layer('edge', W, H);
      e.drawImage(stand, 0, 0); e.globalCompositeOperation = 'destination-out'; e.drawImage(stand, px, px);
      tint(e, e.canvas, sun.night > 0.5 ? '#a8bcf0' : '#ffe6ac'); stamp(ctx, e.canvas, (0.42 * (1 - sun.night) + 0.2 * sun.night) * (1 - sun.cover * 0.6));
    }
  }

  /* ---------- the still ground (drawn once per place and season) ---------- */
  /* grass gets a thickness: a light top edge, a dark lower edge and a small shade on the sand */
  function turf(ctx) {
    var cv = ctx.canvas, W = cv.width, H = cv.height, im;
    try { im = ctx.getImageData(0, 0, W, H); } catch (e) { return; }
    var d = im.data, g = new Uint8Array(W * H), i, x, y;
    for (i = 0; i < g.length; i++) g[i] = d[i * 4 + 1] > d[i * 4] + 10 && d[i * 4 + 1] > d[i * 4 + 2] + 14 ? 1 : 0;
    function lay(p, r, gg, b, a) { p *= 4; d[p] += (r - d[p]) * a; d[p + 1] += (gg - d[p + 1]) * a; d[p + 2] += (b - d[p + 2]) * a; }
    for (y = 6; y < H - 6; y++) for (x = 4; x < W - 4; x++) {
      i = y * W + x;
      if (g[i]) {
        if (!g[i + W] || !g[i + 2 * W]) lay(i, 24, 52, 40, 0.5); else if (!g[i + 4 * W]) lay(i, 24, 60, 40, 0.24);
        if (!g[i - W] || !g[i - 2 * W]) lay(i, 236, 246, 150, 0.34);
      } else if (g[i - W] || g[i - 2 * W] || g[i - 2 * W - 2]) lay(i, 74, 42, 58, 0.34); else if (g[i - 4 * W - 2] || g[i - 3 * W - 2]) lay(i, 74, 42, 58, 0.18);
    }
    ctx.putImageData(im, 0, 0);
  }
  /* a low sand dune, 1.5 to 2.5 tiles wide: a lit back, a soft crest, a shaded lee side (no two alike) */
  D.dune = function (ctx, tx, ty) {
    var h = Art.hash, R = AO.sandRamp(AO.areaMood()), mix = AO.mix, w = 13 + h(tx, ty, 1311) * 9, hh = 5 + h(tx, ty, 1312) * 3.5;
    var X = tx * TS + 8 + (h(tx, ty, 1313) - 0.5) * 8, Y = ty * TS + 11 + (h(tx, ty, 1314) - 0.5) * 5, top = -0.15 - h(tx, ty, 1315) * 0.3, i;
    for (i = -w; i < w; i += 0.5) {                                   // column by column: a long slope on the left, a steep one on the right
      var k = i / w, up = k < -top ? Math.pow((k + 1) / (1 - top), 1.5) : Math.pow((1 - k) / (1 + top), 1.1), y0 = Y - hh * up, lee = k > -top, x = Math.round((X + i) * 2) / 2;
      y0 = Math.round(y0 * 2) / 2; if (up < 0.06) continue;
      for (var y = y0; y < Y; y += 0.5) {
        var d = (y - y0) / Math.max(1, Y - y0), a = (1 - d) * (lee ? 0.85 : 0.75);
        ctx.globalAlpha = a; ctx.fillStyle = lee ? mix(R[0], R[1], 0.3) : mix(R[2], R[3], 0.6); ctx.fillRect(x, y, 0.5, 0.5);
      }
      ctx.globalAlpha = Math.min(1, up * 1.2); ctx.fillStyle = R[3]; if (!lee || up > 0.7) ctx.fillRect(x, y0, 0.5, 0.5);
    }
    ctx.globalAlpha = 1;
  };
  /* shadows painted once, for the scenery beyond the edge of a place: things = [{y, f: draw on g}] */
  D.bake = function (ctx, things) {
    var c = document.createElement('canvas'); c.width = ctx.canvas.width; c.height = ctx.canvas.height; c.id = 'half';
    var g = c.getContext('2d'), s = D.sun(10 * 60, 'sunny'); g.setTransform(ctx.getTransform());
    things.forEach(function (o) { g.save(); g.transform(1, 0, -s.x, -s.y, s.x * o.y, o.y * (1 + s.y)); o.f(g); g.restore(); });
    tint(g, c, '#4a2a3a'); stamp(ctx, c, 0.34);
  };
  D.ground = function (ctx, area) {
    var T = OD.MapT, x, y, vn = AO.noise;
    function tall(tx, ty) { if (!area.inside(tx, ty)) return 0; var t = area.get(tx, ty); return t === T.WALL || t === T.CLIFF ? 2 : (t === T.FENCE ? 1 : 0); }
    // soft relief: slopes to the top-left are lighter, the others darker (a small picture, drawn large and smooth)
    var c = document.createElement('canvas'), k = 4; c.width = area.w * TS / k; c.height = area.h * TS / k;
    var g = c.getContext('2d'), im = g.createImageData(c.width, c.height);
    function hgt(wx, wy) { return vn(wx, wy, 46, 1301) * 0.75 + vn(wx, wy, 19, 1302) * 0.25; }
    for (y = 0; y < c.height; y++) for (x = 0; x < c.width; x++) {
      var t = area.get(Math.floor(x * k / TS), Math.floor(y * k / TS)), flat = t === T.WATER || t === T.SEA || t === T.JETTY || t === T.BRIDGE || t === T.WALL || t === T.FENCE || t === T.CLIFF || t === T.FIELD;
      var s = (hgt(x * k + 5, y * k + 5) - hgt(x * k - 5, y * k - 5)) * 3.2, i = (y * c.width + x) * 4, rim = Math.min(x, y, c.width - 1 - x, c.height - 1 - y) / 12, a = flat ? 0 : Math.min(0.16, Math.abs(s) * 0.3) * Math.min(1, rim);      // fades out at the edge of the place
      im.data[i] = s > 0 ? 255 : 178; im.data[i + 1] = s > 0 ? 238 : 122; im.data[i + 2] = s > 0 ? 196 : 72; im.data[i + 3] = Math.round(a * 255);
    }
    g.putImageData(im, 0, 0);
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(c, 0, 0, area.w * TS, area.h * TS); ctx.restore();
    for (y = 0; y < area.h; y++) for (x = 0; x < area.w; x++) if (area.get(x, y) === T.DUNE && (Art.hash(x, y, 1310) < 0.5 || (x + y) % 3 === 0)) D.dune(ctx, x, y);
    turf(ctx);
    // the shade beside fences, walls and hills: below them and to their right
    for (y = 0; y < area.h; y++) for (x = 0; x < area.w; x++) {
      if (tall(x, y)) continue;
      var X = x * TS, Y = y * TS, up = tall(x, y - 1), left = tall(x - 1, y), n, d;
      for (d = 0; d < up * 4; d++) { ctx.fillStyle = 'rgba(74,42,58,' + (0.28 * (1 - d / (up * 4))).toFixed(3) + ')'; ctx.fillRect(X, Y + d, TS, 1); }
      for (d = 0; d < left * 3; d++) { ctx.fillStyle = 'rgba(74,42,58,' + (0.22 * (1 - d / (left * 3))).toFixed(3) + ')'; ctx.fillRect(X + d, Y, 1, TS); }
    }
  };
})(window.OD);
