/* Oasis Days — v2.1 "Golden Hour": light, colour, sound and little touches. Only for the eyes and ears:
 * nothing here changes the game.
 *   LIGHT   fireflies over grass and water on warm nights; a soft warm pool of light under every lantern,
 *           window and fire at night (on the ground, not only around the flame)
 *   COLOUR  a gentle colour grade for each season by day (spring fresh green, summer warm gold, autumn
 *           amber, winter cool blue) and a little more depth for the pale Falaj valley sand
 *   SOUND   the falaj and the pool babble when you are near water (louder the closer you are), the souq
 *           murmurs in the village by day, small birds sing in the morning and late afternoon
 *   TOUCHES a ring of sparkles when you harvest; falling leaves in autumn and blossom petals in spring
 * Every part fails soft: if something is missing, the game simply plays without it. */
(function (OD) {
  'use strict';
  var TS = OD.TILE, Life = OD.Life, Golden = OD.Golden = { fireflies: [], leaves: [], rings: [] };
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function G() { return OD.Game; }
  function playing() { var g = G(); return g && g.mode === 'play' && g.state && !g.cutscene; }
  function season() { try { return OD.Season.id(G().state); } catch (e) { return 'winter'; } }
  function rainy() { try { return OD.Weather.rainy() || OD.Weather.is('sandstorm'); } catch (e) { return false; } }
  function minute() { var g = G(); return g && g.state ? g.state.minute : 600; }

  /* v2.2 the golden hour, 16:30 - 18:30: 0 outside, rises softly, strongest around 17:30, fades by 18:30 */
  Golden.HOUR = [990, 1110];
  Golden.hour = function (min) {
    var m = min % 1440, a = Golden.HOUR[0], b = Golden.HOUR[1];
    if (m <= a || m >= b) return 0;
    return Math.pow(Math.sin(Math.PI * (m - a) / (b - a)), 0.6);
  };
  /* how long the ground shadows are right now (1 = noon); clouds hide the low sun */
  Golden.shadowK = function () {
    var g = G(); if (!g || g.mode !== 'play' || !g.state || OD.isSelfTest) return 1;
    var c = 0; try { c = OD.Weather.cover(g.state.weather); } catch (e) {}
    return 1 + 1.3 * Golden.hour(g.state.minute) * (1 - Math.min(1, c));
  };

  /* tiles of one kind in the current place (cached per place) */
  var tileCache = {};
  function tilesOf(area, test, key) {
    var k = area.id + ':' + key; if (tileCache[k]) return tileCache[k];
    var out = []; for (var y = 0; y < area.h; y++) for (var x = 0; x < area.w; x++) if (test(area.get(x, y), x, y)) out.push({ x: x, y: y });
    return (tileCache[k] = out);
  }
  function waterTiles(area) { var T = OD.MapT; return tilesOf(area, function (t) { return t === T.WATER || t === T.SPRING; }, 'water'); }
  function greenTiles(area) { var T = OD.MapT; return tilesOf(area, function (t) { return t === T.GRASS || t === T.WATER || t === T.PALM; }, 'green'); }
  Golden.waterNear = function () {                       // 0 (far) .. 1 (right by the water)
    var g = G(), p = g && g.player, A = OD.Map; if (!p || !A) return 0;
    var px = p.x / TS, py = p.y / TS, best = 99;
    waterTiles(A).forEach(function (q) { var d = Math.abs(q.x + 0.5 - px) + Math.abs(q.y + 0.5 - py); if (d < best) best = d; });
    if (A.spring) { var sd = Math.abs(A.spring.x + 2 - px) + Math.abs(A.spring.y + 2 - py); if (sd < best) best = sd; }
    return Math.max(0, 1 - best / 7);
  };

  /* ================= SOUND ================= */
  var snd = null;
  function noise(ac) {
    var b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0), last = 0;
    for (var i = 0; i < d.length; i++) { var w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = last * 3.2 + w * 0.08; }   // a soft brown-ish noise
    return b;
  }
  function loop(ac, out, type, f, q) {
    var s = ac.createBufferSource(); s.buffer = noise(ac); s.loop = true;
    var fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    var g = ac.createGain(); g.gain.value = 0;
    s.connect(fl); fl.connect(g); g.connect(out); s.start(0, Math.random());
    return { gain: g, filter: fl };
  }
  function soundSetup() {
    var A = OD.Audio; if (snd || !A || !A.ac || !A.bus) return;
    snd = { water: loop(A.ac, A.bus.amb, 'bandpass', 900, 0.7), souq: loop(A.ac, A.bus.amb, 'bandpass', 520, 1.1), swell: 0, birdT: 3 };
  }
  var update0 = OD.Audio && OD.Audio.update;
  if (update0) OD.Audio.update = function (dt, game) {
    update0.apply(this, arguments);
    var A = OD.Audio; if (!A.started || !A.ac) return;
    soundSetup(); if (!snd) return;
    var t = A.ac.currentTime, play = playing(), m = minute(), area = OD.Map && OD.Map.id, day = m >= 6 * 60 && m < 19 * 60;
    // the falaj: louder as you come close, a little brook-like wobble
    var near = play ? Golden.waterNear() : 0;
    snd.water.gain.gain.setTargetAtTime(0.11 * near * near, t, 0.4);
    snd.water.filter.frequency.setTargetAtTime(760 + 380 * Math.sin(t * 0.7) + 160 * Math.sin(t * 2.3), t, 0.2);
    // the souq: a soft murmur of people by day in the village, swelling now and then
    snd.swell -= dt;
    if (snd.swell <= 0) { snd.swell = rnd(1.2, 3.2); snd.souqLevel = play && area === 'village' && day && !rainy() ? rnd(0.025, 0.06) : 0; }
    snd.souq.gain.gain.setTargetAtTime(snd.souqLevel || 0, t, 0.8);
    // small birds: mornings and late afternoons, outdoors, not in rain or sandstorms
    var sing = play && !rainy() && ((m >= 6 * 60 && m < 10.5 * 60) || (m >= 15.5 * 60 && m < 18 * 60));
    snd.birdT -= dt;
    if (sing && snd.birdT <= 0) { snd.birdT = rnd(2.5, 7); A.play('chirp'); }
  };

  /* ================= LIGHT, COLOUR AND TOUCHES (drawn in the world, under the light of the day) ================= */
  var air0 = Life.drawAir;
  Life.drawAir = function (ctx, game, t, min) {
    air0.apply(this, arguments);
    if (!playing() || !ctx.canvas || ctx.canvas.id !== 'view') return;
    var A = OD.Map, s = game.state, dt = Math.min(0.1, Math.max(0, t - (Golden.lastT || t))); Golden.lastT = t;
    var R = OD.Render, Z = R.Z(), x0 = R.camX(), y0 = R.camY(), W = OD.VIEW_W / Z, H = OD.VIEW_H / Z, sid = season();
    // ---- falling leaves (autumn) and blossom petals (spring) drifting with the wind
    var leafy = (sid === 'autumn' || sid === 'spring') && !rainy();
    while (leafy && Golden.leaves.length < 18) Golden.leaves.push({ x: x0 + rnd(0, W), y: y0 + rnd(-20, H), vy: rnd(5, 10), ph: rnd(0, 6), c: sid === 'autumn' ? ['#d98a3a', '#c4642a', '#e3b04a'][Math.floor(rnd(0, 3))] : ['#f6c6d6', '#ffffff', '#f2a8c0'][Math.floor(rnd(0, 3))] });
    if (!leafy) Golden.leaves = [];
    var wind = OD.Weather && OD.Weather.wind ? OD.Weather.wind(s.weather) : 0.3;
    Golden.leaves.forEach(function (l) {
      l.ph += dt * 2; l.y += l.vy * dt; l.x += (6 + wind * 10) * dt + Math.sin(l.ph) * 6 * dt;
      if (l.y > y0 + H + 6 || l.x > x0 + W + 10 || l.x < x0 - 20 || l.y < y0 - 40) { l.x = x0 + rnd(-10, W); l.y = y0 - rnd(2, 20); }
      var tw = Math.sin(l.ph * 1.7) > 0 ? 2 : 1, lx = Math.round(l.x * 2) / 2, ly = Math.round(l.y * 2) / 2;      // a small leaf that turns as it falls
      ctx.fillStyle = 'rgba(60,35,15,0.18)'; ctx.fillRect(lx + 2, ly + 6, tw, 0.5);                                  // its faint shadow
      ctx.fillStyle = l.c; ctx.fillRect(lx, ly, tw + 1, 1.5); ctx.fillStyle = 'rgba(90,50,20,0.55)'; ctx.fillRect(lx, ly + 1.5, tw + 1, 0.5);
    });
    // ---- sparkle rings after a harvest
    Golden.rings = Golden.rings.filter(function (r) { r.life -= dt; return r.life > 0; });
    Golden.rings.forEach(function (r) {
      var k = 1 - r.life / r.max, rad = 3 + k * 11;
      ctx.fillStyle = 'rgba(255,240,170,' + (1 - k).toFixed(2) + ')';
      for (var i = 0; i < 8; i++) { var a = i / 8 * Math.PI * 2 + k * 1.5, sx = r.x + Math.cos(a) * rad, sy = r.y + Math.sin(a) * rad * 0.7;
        ctx.fillRect(sx - 0.5, sy, 1.5, 0.5); ctx.fillRect(sx, sy - 0.5, 0.5, 1.5); }
    });
    // ---- fireflies over grass and water on warm nights (moved here, drawn after the light of the day)
    var n = Life.night ? Life.night(min) : 0, warm = sid !== 'winter';
    if (n > 0.55 && warm && !rainy() && A) {
      var spots = greenTiles(A);
      if (Golden.ffArea !== A.id) { Golden.ffArea = A.id; Golden.fireflies = []; }
      while (spots.length && Golden.fireflies.length < 18) { var q = spots[Math.floor(Math.random() * spots.length)]; Golden.fireflies.push({ x: q.x * TS + rnd(0, 16), y: q.y * TS + rnd(-6, 12), ph: rnd(0, 6), sp: rnd(0.6, 1.4), hx: q.x * TS + 8, hy: q.y * TS + 6 }); }
      Golden.fireflies.forEach(function (f) {
        f.ph += dt * f.sp; f.x += Math.cos(f.ph * 1.3) * 5 * dt + (f.hx - f.x) * 0.05 * dt; f.y += Math.sin(f.ph * 0.9) * 4 * dt + (f.hy - f.y) * 0.05 * dt;
        f.b = Math.max(0, Math.sin(f.ph * 2.1)) * Math.min(1, (n - 0.45) * 2.2);
      });
    } else Golden.fireflies = [];
  };

  /* the light of the day: season grade, the valley's depth, warm pools of light on the ground at night */
  var light0 = Life.drawLight;
  Life.drawLight = function (ctx, game, min, t) {
    light0.apply(this, arguments);
    if (!ctx.canvas || ctx.canvas.id !== 'view' || game.mode !== 'play' || OD.isSelfTest) return;
    var W = OD.VIEW_W, H = OD.VIEW_H, n = Life.night ? Life.night(min) : 0, day = 1 - n, sid = season();
    var GRADE = { spring: [150, 220, 130, 0.06], summer: [255, 196, 96, 0.07], autumn: [235, 150, 70, 0.08], winter: [150, 185, 235, 0.06] }[sid];
    ctx.save();
    if (GRADE && day > 0.05) { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(' + GRADE.slice(0, 3).join(',') + ',' + (GRADE[3] * 3 * day).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
    // v2.2 the golden hour: amber light, the low sun warms everything (hidden behind thick clouds)
    var gh = Golden.hour(min); try { gh *= 1 - Math.min(1, OD.Weather.cover(game.state.weather)); } catch (e) {}
    if (gh > 0.01) {
      ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(255,220,175,' + (0.24 * gh).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,150,40,' + (0.24 * gh).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      var sun = ctx.createLinearGradient(0, 0, W * 0.7, H * 0.7);                 // the sun is low in the west: warmer on the left
      sun.addColorStop(0, 'rgba(255,190,110,' + (0.16 * gh).toFixed(3) + ')'); sun.addColorStop(1, 'rgba(255,190,110,0)');
      ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
    }
    if (OD.Map && OD.Map.id === 'falaj' && day > 0.05) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(222,188,140,' + (0.75 * day).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
    // pools of warm light on the ground under lanterns, windows and fires (the flames already glow)
    if (n > 0.2) {
      ctx.globalCompositeOperation = 'lighter';
      var R = OD.Render, CX = R.camX(), CY = R.camY(), Z = R.Z();
      var lights = (Life.lights || []).concat(OD.World && OD.Map ? OD.World.extraLights(OD.Map, game.state) : []);
      lights.forEach(function (l, i) {
        var fl = 0.9 + 0.1 * Math.sin(t * 7 + i * 1.7), x = (l.x - CX) * Z, y = (l.y + (l.win ? 14 : 6) - CY) * Z, rx = (l.r || 24) * 1.1 * Z, ry = rx * 0.45;
        ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
        var g = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
        g.addColorStop(0, 'rgba(255,170,80,' + (0.18 * n * (l.k || 1) * fl).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,170,80,0)');
        ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
      });
    }
    // fireflies glow on top of the night (screen pixels)
    if (Golden.fireflies.length && n > 0.5) {
      ctx.globalCompositeOperation = 'lighter';
      var R2 = OD.Render, CX2 = R2.camX(), CY2 = R2.camY(), Z2 = R2.Z();
      Golden.fireflies.forEach(function (f) {
        if (!f.b || f.b < 0.05) return;
        var x = (f.x - CX2) * Z2, y = (f.y - CY2) * Z2, r = 5 * Z2;
        var g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(210,255,120,' + (0.55 * f.b).toFixed(3) + ')'); g.addColorStop(1, 'rgba(210,255,120,0)');
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
        ctx.fillStyle = 'rgba(245,255,190,' + Math.min(1, f.b).toFixed(2) + ')'; ctx.fillRect(x - 0.5, y - 0.5, 1, 1);
      });
    }
    ctx.restore();
  };

  /* a ring of sparkles when you harvest */
  var use0 = OD.Game.useAction;
  OD.Game.useAction = function () {
    var g = OD.Game, tg = g.player && g.player.target(), r = use0.apply(this, arguments);
    if (r === 'harvest' && tg) Golden.rings.push({ x: tg.x * TS + 8, y: tg.y * TS + 6, life: 0.6, max: 0.6 });
    return r;
  };
})(window.OD);
