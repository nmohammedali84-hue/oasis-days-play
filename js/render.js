/* Oasis Days — draws the place you are in each frame: ground, water, soil and crops,
 * buildings and people (sorted by depth), the camel, effects, weather and the
 * day/night light. */
(function (OD) {
  'use strict';
  var TS = OD.TILE, Art = OD.Art;
  var grounds = {};
  var iconCache = {};

  var Render = OD.Render = {};

  /* 0 = full daylight, ~0.6 = deep night */
  Render.darkness = function (minute) {
    var m = minute;
    if (m < 7 * 60) return 0.22 * (1 - (m - 6 * 60) / 60);
    if (m < 17.5 * 60) return 0;
    if (m < 20 * 60) return 0.55 * (m - 17.5 * 60) / 150;
    return Math.min(0.65, 0.55 + 0.1 * (m - 20 * 60) / 360);
  };
  /* warm orange tint around sunset */
  Render.dusk = function (minute) {
    var m = minute;
    if (m < 16.5 * 60 || m > 20 * 60) return 0;
    return 0.16 * Math.sin(Math.PI * (m - 16.5 * 60) / 210);
  };

  function icon(id) {
    if (!iconCache[id]) iconCache[id] = OD.Art.iconCanvas(id);
    return iconCache[id];
  }

  /* the still ground of a place, drawn once */
  /* drawn at twice the pixels (OD.RES), so fine half-pixel detail stays sharp */
  function buildGround(area) {
    var c = document.createElement('canvas');
    c.width = area.w * TS * OD.RES; c.height = area.h * TS * OD.RES;
    var ctx = c.getContext('2d'), T = OD.MapT, keep = OD.Map;
    ctx.scale(OD.RES, OD.RES);
    OD.Map = area;
    for (var ty = 0; ty < area.h; ty++) for (var tx = 0; tx < area.w; tx++) {
      var t = area.get(tx, ty);
      if (t === T.FIELD) Art.field(ctx, tx, ty);
      else if (t === T.GRASS || t === T.PALM) Art.grass(ctx, tx, ty);
      else if (t === T.FENCE) Art.fence(ctx, tx, ty);
      else if (t === T.ROCK) Art.rock(ctx, tx, ty);
      else if (t === T.DUNE) Art.sand(ctx, tx, ty);     // v3.5 the dunes themselves: OD.Depth.ground
      else if (t === T.WALL) Art.wall(ctx, tx, ty);
      else if (t === T.CLIFF) Art.cliff(ctx, tx, ty);
      else if (area.id === 'village') Art.villageGround(ctx, tx, ty);
      else Art.sand(ctx, tx, ty);
    }
    if (Art.decorate) Art.decorate(ctx, area);   // grass tufts, shrubs, flowers, stones (v1.3)
    if (area.id === 'falaj') {    // a soft frame around each valley plot with its letter
      ['A', 'B', 'C', 'D'].forEach(function (p) {
        area.tilesOf('plot', p).forEach(function (q) { ctx.fillStyle = 'rgba(90,120,60,0.10)'; ctx.fillRect(q.x * TS, q.y * TS, TS, TS); });
      });
    }
    if (area.id === 'terraces' && OD.ArtTerraces) OD.ArtTerraces.ground(ctx, area);      // v4.3 the wadi, steps and channels
    if (area.desert) OD.ArtDesert.ground(ctx, area);      // v5.4
    if (OD.Depth) OD.Depth.ground(ctx, area);     // v3.5 soft relief, shade beside fences and walls
    OD.Map = keep;
    return c;
  }
  /* the ground is drawn once per place and season (v1.5: colours change with the season) */
  Render.season = function () { var s = OD.Game && OD.Game.state; return s && OD.Season && OD.Game.mode === 'play' ? OD.Season.id(s) : 'winter'; };
  Render.ground = function (area) {
    var key = area.id + ':' + Render.season();
    if (!grounds[key]) {
      Object.keys(grounds).forEach(function (k) { if (k.split(':')[1] !== Render.season()) delete grounds[k]; });   // keep memory small
      Art.tuftCollect = []; grounds[key] = buildGround(area); grounds[key].tufts = Art.tuftCollect; Art.tuftCollect = null; }
    area.tufts = grounds[key].tufts;
    return grounds[key];
  };

  /* v1.9.5: the desert around a place, seen on wide screens beside places narrower than the screen
     (drawn once per place and season: sand with ripples and a few dunes, OUT tiles all round) */
  /* v2.9.2 "Every place fills the page": OUTX tiles on each side (enough for the widest view), with real
     scenery: the roads run on to the edge of the screen, the valleys keep their rocky hills, and there are
     dunes, palms, bushes and stones; the village has neighbours' houses outside its wall */
  var OUTX = Render.OUTX = 22, OUTY = 4, outs = {};
  Render.outskirts = function (area) {
    var sid = Render.season(), key = area.id + ':' + sid;
    if (outs[key]) return outs[key];
    Object.keys(outs).forEach(function (k) { if (k.split(':')[1] !== sid) delete outs[k]; });      // keep memory small
    var c = document.createElement('canvas'), W = area.w + OUTX * 2, H = area.h + OUTY * 2, keep = OD.Map;
    c.width = W * TS * OD.RES; c.height = H * TS * OD.RES;
    var g = c.getContext('2d'); g.scale(OD.RES, OD.RES); g.translate(OUTX * TS, OUTY * TS);
    OD.Map = area;
    var AO = OD.ArtOasis, h = Art.hash, hills = area.id === 'falaj' || area.id === 'grove' || area.id === 'terraces', things = [];
    function road(x, y) { return AO && AO.kindAt && AO.kindAt(area, x, y) === 'p'; }
    function nearRoad(x, y) { return road(x, y) || road(x, y + 1) || road(x, y - 1) || road(x + 1, y) || road(x - 1, y); }
    try {
      for (var ty = -OUTY; ty < area.h + OUTY; ty++) for (var tx = -OUTX; tx < area.w + OUTX; tx++) {
        if (tx >= 0 && ty >= 0 && tx < area.w && ty < area.h) continue;
        if (area.seaRow && ty >= area.seaRow - 1) { Art.sand(g, tx, ty); continue; }                   // v4.0 the beach and the sea (coast.js) run on to the edge
        var dx = tx < 0 ? -tx : (tx >= area.w ? tx - area.w + 1 : 0), dy = ty < 0 ? -ty : (ty >= area.h ? ty - area.h + 1 : 0);
        var n = AO && AO.noise ? AO.noise(tx, ty, 3.2, 978) : h(tx, ty, 978), r = h(tx, ty, 977), onRoad = road(tx, ty);
        if (hills && !onRoad && dy > 0 && dx === 0) { Art.cliff(g, tx, ty); continue; }   // the rocky hills around the valley
        if (!onRoad && r < 0.1) { Art.sand(g, tx, ty); things.push({ y: ty - 1, k: 'dune', x: tx }); continue; }
        Art.sand(g, tx, ty);
        if (nearRoad(tx, ty) || dx < 2 || ty < 2) continue;
        var q = h(tx, ty, 981);
        if (hills && dx < 5 && q > 0.72 + dx * 0.04) { things.push({ y: ty, k: q > 0.93 ? 'bush' : 'rock', x: tx }); continue; }   // boulders at the foot of the hills
                                                // palms grow in little groups (the noise), bushes and stones anywhere
        if (n > 0.52 && q < 0.12) things.push({ y: ty, k: 'palm', x: tx });
        else if (q > 0.955) things.push({ y: ty, k: 'bush', x: tx });
        else if (q > 0.935 && Art.rock) things.push({ y: ty, k: 'rock', x: tx });
        else if (n > 0.45 && q > 0.8 && q < 0.86) things.push({ y: ty, k: 'tuft', x: tx });
      }
      if (area.id === 'village') [[-6, 3], [area.w + 3, 4], [-11, 11], [area.w + 8, 10]].forEach(function (p) {
        things = things.filter(function (o) { return Math.abs(o.x - p[0] - 1) > 3 || Math.abs(o.y - p[1]) > 2; });
        things.push({ x: p[0], y: p[1] + 1, k: 'house' });
      });
      things.sort(function (a, b) { return a.y - b.y; });
      function thing(g, o) {
        if (o.k === 'dune') OD.Depth.dune(g, o.x, o.y + 1);
        else if (o.k === 'palm') Art.palm(g, o.x * TS + 8, o.y * TS + 15, OD.PALM_TRUNK || 22, OD.PALM_S || 1, OD.Season ? OD.Season.palmFruit() : false);
        else if (o.k === 'bush') Art.shrub(g, o.x, o.y, 0);
        else if (o.k === 'rock') Art.rock(g, o.x, o.y);
        else if (o.k === 'house') Art.house(g, o.x * TS, (o.y - 1) * TS);
        else if (Art.tuft) for (var i = 0; i < 3; i++) Art.tuft(g, o.x * TS + 2 + h(o.x, o.y, 983 + i) * 12, o.y * TS + 5 + h(o.x, o.y, 987 + i) * 9, 1);
      }
      things.forEach(function (o) { if (o.k === 'dune') thing(g, o); });
      OD.Depth.bake(g, things.filter(function (o) { return o.k === 'palm' || o.k === 'bush' || o.k === 'rock' || o.k === 'house'; }).map(function (o) { return { y: o.y * TS + 14, f: function (c) { thing(c, o); } }; }));     // v3.5
      things.forEach(function (o) { if (o.k !== 'dune') thing(g, o); });
    } finally { OD.Map = keep; }
    if (area.desert) OD.ArtDesert.tint(g, area, -OUTX * TS, -OUTY * TS, W * TS, H * TS);      // v5.4
    return (outs[key] = c);
  };

  /* v1.7: the camera follows the farmer smoothly on places bigger than the screen */
  var cam = Render.cam = { x: 0, y: 0, area: null, t: 0 };
  /* v1.7.2: a closer camera (x1.5) while playing, so the farmer and the farm read clearly.
     Settings -> "Closer camera" turns it off. 2 canvas pixels x 1.5 = 3 per world pixel: still crisp.
     The self-test runs at x1 unless it asks for the zoom (OD.testZoom). */
  Render.Z = function () {
    var G = OD.Game, st = OD.Audio && OD.Audio.settings;
    if (!G || G.mode !== 'play') return 1;
    if (OD.isSelfTest && !OD.testZoom) return 1;
    return st && st.closeCam === true ? 1.5 : 1;                     // v1.9.5: x1 by default (the true pixel-farm scale)
  };
  function camTarget(area, game) {
    var Z = Render.Z(), VW = OD.VIEW_W / Z, VH = OD.VIEW_H / Z;
    var p = game.player, maxX = Math.max(0, area.w * TS - VW), maxY = Math.max(0, area.h * TS - VH);
    // v1.9.5: a place narrower than the screen (wide screens) sits in the middle, with desert around it
    var midX = area.w * TS < VW ? Math.round((area.w * TS - VW) / 2) : null, midY = area.h * TS < VH ? Math.round((area.h * TS - VH) / 2) : null;
    if (!p || game.mode !== 'play') return { x: midX !== null ? midX : 0, y: midY !== null ? midY : 0 };
    return { x: midX !== null ? midX : Math.max(0, Math.min(maxX, p.x - VW / 2)), y: midY !== null ? midY : Math.max(0, Math.min(maxY, p.y - 8 - VH / 2)) };
  }
  Render.snapCamera = function () { var g = OD.Game, tg = camTarget(OD.Map, g); cam.x = tg.x; cam.y = tg.y; cam.area = OD.Map.id; cam.t = g.time; };
  Render.updateCamera = function (game) {
    var area = OD.Map, tg = camTarget(area, game), dt = Math.max(0, Math.min(0.1, game.time - cam.t));
    cam.t = game.time;
    if (cam.area !== area.id || game.mode !== 'play' || Math.abs(tg.x - cam.x) + Math.abs(tg.y - cam.y) > 260) { cam.x = tg.x; cam.y = tg.y; cam.area = area.id; return; }
    var k = 1 - Math.exp(-dt * 7);
    cam.x += (tg.x - cam.x) * k; cam.y += (tg.y - cam.y) * k;
    if (Math.abs(tg.x - cam.x) < 0.3) cam.x = tg.x; if (Math.abs(tg.y - cam.y) < 0.3) cam.y = tg.y;
  };
  /* whole world pixels, so pixel art never blurs */
  Render.camX = function () { return Math.round(cam.x); };
  Render.camY = function () { return Math.round(cam.y); };

  /* small picture of a place for the map screen (the whole place, 192 x 144) */
  Render.thumb = function (area, scale) {
    var c = document.createElement('canvas');
    c.width = OD.BASE_VIEW_W * scale; c.height = OD.VIEW_H * scale;
    var ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    if (!area) return c;
    var keep = OD.Map; OD.Map = area;
    var tmp = document.createElement('canvas'); tmp.width = area.w * TS * OD.RES; tmp.height = area.h * TS * OD.RES;
    var tctx = tmp.getContext('2d'); tctx.scale(OD.RES, OD.RES);
    try { drawPlace(tctx, OD.Game, area, 0, false); } finally { OD.Map = keep; }
    ctx.drawImage(tmp, 0, 0, c.width, c.height);
    return c;
  };

  /* v5.5: the whole place as one picture, with the farmer in it, at two pixels for each game pixel (no weather, no night) */
  Render.photo = function (area) {
    var keep = OD.Map, c = document.createElement('canvas'), g; c.width = area.w * TS * 2; c.height = area.h * TS * 2; g = c.getContext('2d'); g.scale(2, 2); g.imageSmoothingEnabled = false;
    OD.Map = area;
    Render.farmer = true; try { drawPlace(g, OD.Game, area, OD.Game.time, false); } finally { OD.Map = keep; Render.farmer = false; }
    return c;
  };

  Render.draw = function (ctx, game) {
    var t = game.time, area = OD.Map;
    Render.updateCamera(game);
    var cx = Render.camX(), cy = Render.camY(), Z = Render.Z();
    ctx.fillStyle = '#e1c186'; ctx.fillRect(0, 0, OD.VIEW_W, OD.VIEW_H);      // sand under everything, so no edge is ever left unpainted
    ctx.save(); ctx.scale(Z, Z); ctx.translate(-cx, -cy);   // the world moves under the camera (v1.7.2: and is drawn x1.5)
    if (cx < 0 || cy < 0 || cx + OD.VIEW_W / Z > area.w * TS || cy + OD.VIEW_H / Z > area.h * TS) ctx.drawImage(Render.outskirts(area), -OUTX * TS, -OUTY * TS, (area.w + OUTX * 2) * TS, (area.h + OUTY * 2) * TS);
    drawPlace(ctx, game, area, t, true);
    var s = game.state;
    // particles (water drops, soil, sparkles) and floating "+1"
    game.particles.forEach(function (p) {
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x * 2) / 2, Math.round(p.y * 2) / 2, 1, 1);
      ctx.globalAlpha = Math.min(1, p.life * 2) * 0.6; ctx.fillRect(Math.round(p.x * 2) / 2 - 0.5, Math.round(p.y * 2) / 2 + 1, 0.5, 0.5);
    });
    ctx.globalAlpha = 1;
    var minute = s && game.mode === 'play' ? s.minute : Render.titleMinute;
    if (OD.Life) OD.Life.drawAir(ctx, game, t, minute);
    if (OD.Tutorial && OD.Tutorial.drawArrow && ctx.canvas && ctx.canvas.id === 'view') OD.Tutorial.drawArrow(ctx, game, t);   // v1.9.9 guide arrow
    game.floaters.forEach(function (f) {
      ctx.globalAlpha = Math.min(1, f.life * 2);
      if (f.icon) ctx.drawImage(icon(f.icon), Math.round(f.x) - 12, Math.round(f.y) - 10, 10, 10);
      ctx.font = 'bold 8px monospace'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#2b1d14'; ctx.fillText(f.text, Math.round(f.x), Math.round(f.y) - 8);
      ctx.fillStyle = '#fff6c0'; ctx.fillText(f.text, Math.round(f.x) - 1, Math.round(f.y) - 9);
    });
    ctx.globalAlpha = 1;
    ctx.restore();                                       // from here on: the screen (weather, light)
    // heat shimmer on hot days: thin strips of the picture wobble sideways
    if (game.mode === 'play' && OD.Weather.is('hot') && ctx.canvas && area.id !== 'terraces') {
      // copy the picture once, then shift a few bands of it (only every 30th of a second)
      var cv = ctx.canvas, sc = Render.scratch || (Render.scratch = document.createElement('canvas'));
      if (sc.width !== cv.width) { sc.width = cv.width; sc.height = cv.height; }
      var top = Math.floor(cv.height * 0.3), bands = [];
      for (var py = top; py < cv.height; py += 8) { var off = Math.round(Math.sin(t * 3.2 + py * 0.05) * 1.4); if (off) bands.push([py, off]); }
      if (bands.length) {
        var sg = sc.getContext('2d');
        sg.drawImage(cv, 0, top, cv.width, cv.height - top, 0, top, cv.width, cv.height - top);
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
        bands.forEach(function (b) { ctx.drawImage(sc, 0, b[0], cv.width, 8, b[1], b[0], cv.width, 8); });
        ctx.restore();
      }
    }
    if (game.mode === 'play') OD.Weather.draw(ctx, t, game.cutscene || !game.player ? null : { x: (game.player.x - cx) * Z, y: (game.player.y - cy) * Z });

    // the light of the day: smooth colour grading, glowing lanterns and windows, stars (life.js)
    if (OD.Life) OD.Life.drawLight(ctx, game, minute, t);
    if (OD.World && ctx.canvas && ctx.canvas.id === 'view') OD.World.syncBubbles();     // speech bubbles follow the speakers
    else {
      var dark = Render.darkness(minute);
      if (dark > 0) { ctx.fillStyle = 'rgba(14,20,62,' + dark.toFixed(3) + ')'; ctx.fillRect(0, 0, OD.VIEW_W, OD.VIEW_H); area.lanterns.forEach(function (l) { glow(ctx, l.x, l.y, 34, dark * 0.55); }); }
    }
  };
  /* the title screen shows the farm in warm late-afternoon light */
  Render.titleMinute = 16 * 60 + 50;

  /* everything that belongs to a place (no weather / light) */
  function drawPlace(ctx, game, area, t, live) {
    var T = OD.MapT, s = game.state, playing = game.mode === 'play' && s;
    ctx.drawImage(Render.ground(area), 0, 0, area.w * TS, area.h * TS);
    if (area.seaRow && OD.Coast) OD.Coast.drawSea(ctx, area, t, live);          // v4.0
    if (area.id === 'terraces' && OD.Terraces) OD.Terraces.drawFloor(ctx, area, t);      // v4.3
    var low = live && OD.Weather.is('drought');
    for (var ty = 0; ty < area.h; ty++) for (var tx = 0; tx < area.w; tx++) {
      var tt = area.get(tx, ty);
      if (tt === T.WATER) { Art.water(ctx, tx, ty, t); if (low) { ctx.fillStyle = 'rgba(201,166,108,0.45)'; ctx.fillRect(tx * TS, ty * TS + 3, TS, 4); } }
      else if (tt === T.BRIDGE) Art.bridge(ctx, tx, ty, t);
      else if (tt === T.DRY) Art.dry(ctx, tx, ty);
      else if (tt === T.BROKEN) Art.broken(ctx, tx, ty);
      else if (tt === T.EXIT && area.exitLocked(area.exitSide(tx, ty))) Art.rockfall(ctx, tx, ty);
    }
    if (area.spring) Art.spring(ctx, area.spring, t, low);

    var sprites = [], stand = live && OD.Depth ? OD.Depth.begin(ctx) : null, sctx = stand || ctx;     // v3.5 standing things get their own layer (shadows, edges, reflections)
    var store = playing ? OD.Game.plotStore(area.id, s) : null;
    if (playing && area.id === 'farm') {
      Object.keys(s.debris).forEach(function (k) { var p = k.split(','); Art.debris(ctx, +p[0], +p[1], s.debris[k]); });
      Object.keys(s.ditches).forEach(function (k) { var p = k.split(','); Art.ditch(ctx, +p[0], +p[1]); });
    }
    // the plot whose water turn is running (Falaj valley)
    if (playing && area.id === 'falaj') {
      var turn = OD.Falaj.turnAt(s.minute);
      if (turn && OD.Falaj.reaches(s, turn)) area.tilesOf('plot', turn).forEach(function (q) { Art.turnWater(ctx, q.x, q.y, t); });
    }
    if (store) {
      var hot = OD.Weather.is('hot');
      Object.keys(store).forEach(function (k) {
        var p = k.split(','), x = +p[0], y = +p[1], pl = store[k];
        Art.soil(ctx, x, y, pl.wet && (!hot || pl.wet2 || !pl.crop) ? true : false, OD.Soil ? OD.Soil.level(s, area.id, x, y) : 1);
        if (pl.wet && hot && !pl.wet2 && pl.crop) { ctx.fillStyle = 'rgba(94,63,36,0.45)'; ctx.fillRect(x * TS + 1, y * TS + 1, 14, 7); }
        if (pl.manured && !pl.crop) { Art.px(ctx, x * TS + 5, y * TS + 6, '#4a2e16'); Art.px(ctx, x * TS + 10, y * TS + 9, '#4a2e16'); Art.px(ctx, x * TS + 7, y * TS + 11, '#4a2e16'); }
        if (pl.sand) { Art.sandOnSoil(ctx, x, y); return; }
        if (pl.crop) sprites.push({ y: y * TS + 13, low: true, f: function () { drawCrop(ctx, x, y, pl, t, hot); } });      // low: no cast shadow on the dark soil (nobody sees it, and a full field has 70)
      });
      if (OD.Beds) OD.Beds.draw(ctx, area, s, t, sprites);     // v4.1 garden beds: edging, paths and signs
    }

    if (Art.drawTufts) Art.drawTufts(ctx, area, t);                // grass tufts swaying in the wind (v1.5)
    if (live && OD.Life) OD.Life.drawGround(ctx, game, t);
    if (playing && OD.World) OD.World.drawFloor(ctx, area, t);       // majlis, fish mat, merchant cart, neighbours' fields
    // the title screen: Mezyona resting by her shelter
    if (game.mode === 'title' && area.id === 'farm' && area.camelHome) {
      var ch = area.camelHome;
      sprites.push({ y: ch.y * TS + 13, f: function () { Art.camel(ctx, ch.x * TS + 8, ch.y * TS + 13, 'left', 0, { sit: true, blanket: '#a8322a', t: t }); } });
    }
    // the tile the farmer is facing
    if (live && playing && game.player && !OD.UI.isOpen() && !game.cutscene) {
      var tg = game.player.target();
      if (area.inside(tg.x, tg.y)) {
        var a = 0.55 + 0.3 * Math.sin(t * 6);
        ctx.fillStyle = 'rgba(255,250,230,' + a.toFixed(2) + ')';
        var X = tg.x * TS, Y = tg.y * TS;
        ctx.fillRect(X, Y, 4, 1); ctx.fillRect(X, Y, 1, 4);
        ctx.fillRect(X + 12, Y, 4, 1); ctx.fillRect(X + 15, Y, 1, 4);
        ctx.fillRect(X, Y + 15, 4, 1); ctx.fillRect(X, Y + 12, 1, 4);
        ctx.fillRect(X + 12, Y + 15, 4, 1); ctx.fillRect(X + 15, Y + 12, 1, 4);
      }
    }

    area.palms.forEach(function (p) {
      sprites.push({ y: p.y * TS + 14, f: function () { Art.palm(ctx, p.x * TS + 8, p.y * TS + 15, OD.PALM_TRUNK || 22, OD.PALM_S || 1, OD.Season ? OD.Season.palmFruit() : true); } });
    });
    area.signs.forEach(function (sg) {
      sprites.push({ y: sg.y * TS + 15, f: function () { Art.sign(ctx, sg.x, sg.y, (area.signText || {})[sg.x + ',' + sg.y] || ''); } });
    });
    area.objects.forEach(function (o) {
      var X = o.x * TS, Y = o.y * TS, by = (o.y + o.h) * TS - 1;
      var f = { 8: function () { Art.tent(ctx, X, Y, t); if (playing && s.world && s.world.tentDecor && Art.tentDecor) Art.tentDecor(ctx, X + 4, Y + 6, s.world.tentDecor); }, 9: function () { Art.stall(ctx, X, Y, t); }, 12: function () { Art.storehouse(ctx, X, Y); },
        13: function () { Art.shelter(ctx, X, Y); }, 19: function () { Art.house(ctx, X, Y); }, 20: function () { Art.teaStand(ctx, X, Y, t); },
        30: function () { Art.forge(ctx, X, Y, t); }, 31: function () { Art.keeperHouse(ctx, X, Y, t); } }[o.t];
      if (f) sprites.push({ y: by, f: f });
    });
    area.decor.forEach(function (d) {
      var f = d.t === T.SHRUB ? Art.shrub : (d.t === T.WELL ? Art.well : (d.t === T.POTS ? Art.pots : Art.turnBoard));
      sprites.push({ y: d.y * TS + 14, f: function () { f(ctx, d.x, d.y, t); } });
    });
    if (area.ghaf) sprites.push({ y: area.ghaf.y * TS + 14, f: function () { Art.ghaf(ctx, area.ghaf.x, area.ghaf.y); } });
    if (area.trough) sprites.push({ y: area.trough.y * TS + 13, f: function () { Art.trough(ctx, area.trough.x, area.trough.y, s ? s.trough : 0, OD.CONFIG.troughCapacity); } });
    if (area.feeder) sprites.push({ y: area.feeder.y * TS + 13, f: function () { Art.feeder(ctx, area.feeder.x, area.feeder.y, s && s.camel.fedDay === s.day); } });
    if (area.board) sprites.push({ y: area.board.y * TS + 15, f: function () { Art.board(ctx, area.board.x, area.board.y); } });
    if (area.toolbox) sprites.push({ y: area.toolbox.y * TS + 13, f: function () { Art.toolbox(ctx, area.toolbox.x, area.toolbox.y); } });
    if (area.rug) Art.rug(ctx, area.rug, playing && OD.Oasis.rashidHere(s), t);
    if (area.spring) sprites.push({ y: (area.spring.y + 3) * TS, f: function () { Art.levelPost(ctx, (area.spring.x + 3) * TS + 2, area.spring.y * TS + 22, live ? OD.Weather.waterLevel() : 'normal'); } });
    if (playing && area.id === 'farm' && s.camel.manure > 0) {
      var ms = area.manureSpot;
      sprites.push({ y: ms.y * TS + 12, f: function () { Art.manure(ctx, ms.x, ms.y); } });
    }
    if (playing) s.pickups.forEach(function (pk) {
      if ((pk.area || 'path') !== area.id) return;
      if (pk.kind === 'stone') Art.stonePile(ctx, pk.x, pk.y); else if (pk.kind === 'wood') Art.woodPile(ctx, pk.x, pk.y); else Art.pickup(ctx, pk.x, pk.y, pk.kind, t);
    });
    // v1.4: villagers walking their day, children, chickens, cats (world.js); Uncle Saeed at work stands behind his stall counter
    if (OD.Soil) OD.Soil.sprites(sctx, area, t, function (y, fn) { sprites.push({ y: y, f: fn }); });     // v4.2 the compost pit
    if (OD.Shade) OD.Shade.sprites(sctx, area, t, function (y, fn) { sprites.push({ y: y, f: fn }); });     // v4.4 the shade house
    if (OD.StandArt) OD.StandArt.sprites(sctx, area, t, function (y, fn) { sprites.push({ y: y, f: fn }); });     // v4.6 the farm stand
    if (OD.WorkshopArt) OD.WorkshopArt.sprites(sctx, area, t, function (y, fn) { sprites.push({ y: y, f: fn }); });     // v4.7 the workshop
    if (OD.Family) OD.Family.sprites(sctx, area, t, function (y, fn) { sprites.push({ y: y, f: fn }); });     // v5.2 the family house
    if (OD.FairArt) OD.FairArt.sprites(sctx, area, t, function (y, fn) { sprites.push({ y: y, f: fn }); });     // v4.8 the fair board
    if (OD.GrowArt) OD.GrowArt.sprites(sctx, area, t, function (y, fn) { sprites.push({ y: y, f: fn }); });     // v5.0 the village's building sites
    if (playing && OD.Critters) OD.Critters.sprites(sctx, area, t, function (y, fn) { sprites.push({ y: y, f: fn }); });     // v2.7 hens, hives, gazelles
    if (playing && OD.Fest) OD.Fest.sprites(sctx, area, t, function (y, fn) { sprites.push({ y: y, f: fn }); });     // v2.6 festival flags and lanterns
    if (OD.Coast) OD.Coast.sprites(sctx, area, t, function (y, fn, low) { sprites.push({ y: y, f: fn, low: low }); });     // v4.0 the dhow and the people of the coast
    if (OD.NightLight) OD.NightLight.sprites(sctx, area, t, function (y, fn) { sprites.push({ y: y, f: fn }); });     // v5.7 lamps
    if (OD.Terraces) OD.Terraces.sprites(sctx, area, t, function (y, fn, low) { sprites.push({ y: y, f: fn, low: low }); });     // v4.3
    if (OD.Decor) OD.Decor.sprites(sctx, area, t, function (y, fn, low) { sprites.push({ y: y, f: fn, low: low }); }, live);     // v5.5 the garden things
    if (OD.Desert) OD.Desert.sprites(sctx, area, t, function (y, fn, low) { sprites.push({ y: y, f: fn, low: low }); });     // v5.4
    if (OD.Mapper) OD.Mapper.sprites(sctx, area, t, function (y, fn) { sprites.push({ y: y, f: fn }); });     // v5.7 the map maker
    if (OD.Grove) OD.Grove.sprites(sctx, area, t, function (y, fn) { sprites.push({ y: y, f: fn }); });     // v2.4 the old palms and the press
    if (playing && OD.Ranch) OD.Ranch.sprites(sctx, area, t, function (y, fn) { sprites.push({ y: y, f: fn }); });     // v1.7 animals, fences, barn, fire
    if (playing && s.world) OD.World.sprites(sctx, area, t, function (y, fn) { sprites.push({ y: y, f: fn }); });
    else {
      var spot = area.npcSpots || {};
      if (spot0(area, 'khalfan')) sprites.push({ y: spot.khalfan.y * TS + 13, f: function () { Art.khalfan(ctx, spot.khalfan.x * TS + 8, spot.khalfan.y * TS + 13, t); } });
      if (spot0(area, 'obaid')) sprites.push({ y: spot.obaid.y * TS + 13, f: function () { Art.obaid(ctx, spot.obaid.x * TS + 8, spot.obaid.y * TS + 13, t); } });
      if (spot.hessa) sprites.push({ y: spot.hessa.y * TS + 13, f: function () { Art.hessa(ctx, spot.hessa.x * TS + 8, spot.hessa.y * TS + 13, t); } });
    }
    if (playing && !game.cutscene && live) game.entities.forEach(function (e) { sprites.push({ y: e.y, f: function () { e.draw(ctx, t, game); } }); });
    else if (playing && Render.farmer && s.area === area.id && game.player) sprites.push({ y: game.player.y, f: function () { game.player.draw(ctx, t, game); } });      // v5.5 the farm photo
    if (playing && (!live || game.cutscene) && s.camel.area === area.id && !s.camel.riding) sprites.push({ y: s.camel.y, f: function () { Art.camel(ctx, s.camel.x, s.camel.y, s.camel.facing, 0, { blanket: OD.Camel.blanket(s.camel) }); } });

    sprites.sort(function (a, b) { return a.y - b.y; });
    if (stand) OD.Depth.paint(ctx, stand, sprites, function (c) { ctx = c; }, area, game, t);
    else sprites.forEach(function (sp) { sp.f(); });
  }

  function spot0(area, who) { return area.npcSpots && area.npcSpots[who]; }
  function glow(ctx, x, y, r, a) {
    var g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, 'rgba(255,180,80,' + a.toFixed(3) + ')');
    g.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function drawCrop(ctx, x, y, pl, t, hot) {
    var crop = pl.crop, stage = OD.cropStage(crop), care = OD.Game.care(crop);
    Art.crop(ctx, crop.type, stage, x * TS, y * TS, t);
    if (care === 'wilted' || care === 'stopped') Art.wilt(ctx, x * TS, y * TS);
    if (pl.weed) Art.weed(ctx, x * TS + 7, y * TS + 2, 1);
    if (!pl.wet || (hot && !pl.wet2)) { if (!OD.cropRipe(crop)) Art.thirsty(ctx, x * TS, y * TS, t); }
    if (OD.cropRipe(crop) && Math.sin(t * 2.2 + x * 2.7 + y * 4.4) > 0.9) {
      var sx = x * TS + 13, sy = y * TS + 2 - (crop.type === 'dates' ? 18 : 0);
      ctx.fillStyle = '#fffbe0';
      ctx.fillRect(sx, sy - 1, 1, 3); ctx.fillRect(sx - 1, sy, 3, 1);
    }
  }
})(window.OD);
