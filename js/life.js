/* Oasis Days — v1.3 "Living Oasis": life and light. Everything here is only for the eyes;
 * it never changes the game.
 *   - birds that peck and fly off when you come close, butterflies near flowers,
 *     dust puffs under footsteps, smoke from Uncle Saeed's chimney, passing cloud shadows,
 *     puddles while it rains
 *   - weather pictures: slanted rain with splashes, a sandstorm with moving haze and
 *     blowing sand, heat on hot days (the heat shimmer itself is in render.js)
 *   - the light of the day: smooth colour grading (warm morning, bright noon, golden
 *     evening, blue night), lanterns and windows that glow at night, stars. */
(function (OD) {
  'use strict';
  var TS = OD.TILE, Art = OD.Art, hash = Art.hash;
  var W = OD.VIEW_W, H = OD.VIEW_H;
  if (OD.viewResize) OD.viewResize.push(function () { W = OD.VIEW_W; H = OD.VIEW_H; });   // v2.3
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }

  var Life = OD.Life = { area: null, birds: [], flies: [], puffs: [], smoke: [], clouds: [], puddles: [], lights: [], lastStep: -1, smokeT: 0 };

  function openSpots(area, n, avoid) {
    var T = OD.MapT, out = [];
    for (var tries = 0; tries < 200 && out.length < n; tries++) {
      var x = 2 + Math.floor(Math.random() * (area.w - 4)), y = 2 + Math.floor(Math.random() * (area.h - 4)), t = area.get(x, y);
      if (t !== T.SAND && t !== T.GRASS) continue;
      var p = { x: x * TS + 4 + Math.random() * 8, y: y * TS + 6 + Math.random() * 6 };
      if (avoid && dist(p, avoid) < 70) continue;
      out.push(p);
    }
    return out;
  }
  Life.reset = function (area) {
    Life.area = area.id; Life.birds = []; Life.flies = []; Life.smoke = []; Life.puffs = [];
    // v1.8.1: little flocks of sparrows and doves (numbers: OD.FAUNA.birds)
    var B = OD.FAUNA && OD.FAUNA.birds, nf = B ? (area.id === 'farm' ? B.flocks.farm : B.flocks.other) : 1;
    openSpots(area, nf).forEach(function (c, fi) {
      var n = B ? Math.round(rnd(B.perFlock[0], B.perFlock[1] + 0.49)) : 4, kind = fi === 0 ? 'dove' : 'sparrow';
      for (var i = 0; i < n; i++) Life.birds.push({ x: c.x + rnd(-10, 10), y: c.y + rnd(-5, 5), state: 'ground', t: rnd(0, 3), next: rnd(1, 3), kind: kind, dir: Math.random() < 0.5 ? -1 : 1, flock: fi, ph: rnd(0, 6) });
    });
    Life.mood = 'new';
    // birds of prey circling slowly high over the oasis
    Life.high = [];
    for (var hi = 0; hi < (B ? B.circling : 0); hi++) {
      var hs = openSpots(area, 1)[0] || { x: area.w * TS / 2, y: area.h * TS / 2 };
      Life.high.push({ cx: hs.x, cy: hs.y, r: rnd(B.circleRadius[0], B.circleRadius[1]), a: rnd(0, 6.3), sp: rnd(B.circleSpeed[0], B.circleSpeed[1]) * Math.PI * 2 * (hi % 2 ? 1 : -1), drift: rnd(-3, 3) });
    }
    var fl = area.flowers || [];
    for (var i = 0; i < Math.min(3, fl.length); i++) {
      var k = Math.floor(hash(i, fl.length, 401) * fl.length);
      Life.flies.push({ hx: fl[k].x, hy: fl[k].y, ph: rnd(0, 6), c: ['#f2e15c', '#f7f3ea', '#f2a24a'][i % 3] });
    }
    Life.clouds = [0, 1, 2].map(function (i) { return { x: rnd(-60, W), y: rnd(20, H - 20), r: rnd(34, 56), v: rnd(3, 5.5) }; });
    Life.puddles = openSpots(area, 9).map(function (p) { return { x: p.x, y: p.y, r: rnd(3, 6) }; });
    // things that glow at night: lanterns, windows, the forge fire
    Life.lights = (area.lanterns || []).map(function (l) { return { x: l.x, y: l.y, r: 30, k: 1 }; });
    area.objects.forEach(function (o) {
      var X = o.x * TS, Y = o.y * TS;
      if (o.t === 19) { Life.lights.push({ x: X + 11, y: Y + 16, r: 16, k: 0.8, win: true }); Life.lights.push({ x: X + 42, y: Y + 16, r: 16, k: 0.8, win: true }); }
      if (o.t === OD.MapT.STONEHOUSE) [9, 40].forEach(function (d) { Life.lights.push({ x: X + d, y: Y + 13, r: 16, k: 0.8, win: true }); });      // v4.3 Umm Suhail's house
      if (o.t === 30) Life.lights.push({ x: X + 8, y: Y + 8, r: 26, k: 0.9 });
      if (o.t === 20) Life.lights.push({ x: X + 16, y: Y + 4, r: 22, k: 0.7 });
    });
  };

  Life.update = function (dt, game) {
    var area = OD.Map;
    if (!area) return;
    if (Life.area !== area.id) Life.reset(area);
    var p = game.player, playing = game.mode === 'play' && game.state && !game.cutscene;
    // birds (v1.8.1: a little flock flies up together; they hide in rain and sandstorms; fewer at night)
    var B = OD.FAUNA ? OD.FAUNA.birds : null, minute = game.state && game.mode === 'play' ? game.state.minute : 16 * 60 + 50, hr = minute / 60;
    var night = hr >= 19.5 || hr < 5.5, hide = !!OD.Weather && game.state && (OD.Weather.rainy() || OD.Weather.is('sandstorm'));
    var scare = B ? B.scareDist : 34, AW = area.w * TS, startled = {};
    function flyUp(b, from) { b.state = 'fly'; b.vx = (b.x >= from.x ? 1 : -1) * rnd(55, 75); b.vy = -rnd(35, 55); b.dir = b.vx > 0 ? 1 : -1; Life.flown = (Life.flown || 0) + 1; }
    // the weather turns or night falls: the birds fly off to shelter (one flock of doves stays the night)
    var mood = hide ? 'hide' : (night ? 'night' : 'day');
    if (Life.mood === 'new') { Life.mood = mood; Life.birds.forEach(function (b) { if (hide || (night && b.flock >= (B ? B.nightFlocks : 1))) { b.state = 'gone'; b.back = 5; } }); }
    if (Life.mood && Life.mood !== mood && mood !== 'day') Life.birds.forEach(function (b) { if (b.state === 'ground' && (hide || b.flock >= (B ? B.nightFlocks : 1))) flyUp(b, { x: b.x - 1, y: b.y }); });
    Life.mood = mood;
    Life.birds.forEach(function (b) {
      b.t += dt;
      if (b.state === 'ground') {
        if (b.t > b.next && !night) { b.x += rnd(-3, 3); b.dir = Math.random() < 0.5 ? -1 : 1; b.next = b.t + rnd(1, 3.5); b.hopT = b.t; }
        if (playing && p && dist(p, b) < scare) { startled[b.flock] = true; flyUp(b, p); }
      } else if (b.state === 'fly') {
        b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 6 * dt;
        if (b.x < -20 || b.x > AW + 20 || b.y < -20) { b.state = 'gone'; b.back = B ? rnd(B.backAfter[0], B.backAfter[1]) : rnd(10, 22); }
      } else if ((b.back -= dt) <= 0) {
        if (hide || (night && b.flock >= (B ? B.nightFlocks : 1))) { b.back = 5; return; }
        // the whole flock lands together somewhere new
        var mates = Life.birds.filter(function (m) { return m.flock === b.flock && m.state === 'gone'; }), sp = openSpots(area, 1, p)[0];
        if (sp) mates.forEach(function (m) { m.x = sp.x + rnd(-10, 10); m.y = sp.y + rnd(-5, 5); m.state = 'ground'; m.t = 0; m.next = 1; });
      }
    });
    // one bird startled = its whole little flock flies up (with a flutter of wings)
    Object.keys(startled).forEach(function (fk) {
      Life.birds.forEach(function (m) { if (String(m.flock) === fk && m.state === 'ground') flyUp(m, p); });
      if (playing) OD.Audio.play('flap');
    });
    // birds circling high in the daytime
    (Life.high || []).forEach(function (h) { h.a += h.sp * dt; h.cx += h.drift * dt; if (h.cx < 0 || h.cx > AW) h.drift = -h.drift; });
    // songs: chirps in the morning (fewer later), an owl now and then at night
    if (playing && B) {
      if ((Life.chirpT = (Life.chirpT === undefined ? 3 : Life.chirpT) - dt) <= 0) {
        var morning = hr >= 5.5 && hr < 10, any = Life.birds.some(function (b) { return b.state === 'ground'; });
        Life.chirpT = morning ? rnd(B.chirpMorning[0], B.chirpMorning[1]) : rnd(B.chirpDay[0], B.chirpDay[1]);
        if (!night && !hide && any) OD.Audio.play('chirp');
      }
      if ((Life.owlT = (Life.owlT === undefined ? rnd(8, 20) : Life.owlT) - dt) <= 0) {
        Life.owlT = rnd(B.owlEvery[0], B.owlEvery[1]);
        if ((hr >= 20 || hr < 5) && !hide) OD.Audio.play('owl');
      }
    }
    // dust puffs under footsteps
    if (playing && p && p.moving) {
      var fr = Math.floor(p.walkT * 8) % 4, riding = game.state.camel.riding;
      if (fr !== Life.lastStep && (fr === 1 || fr === 3)) {
        var n = riding ? 3 : 2;
        for (var i = 0; i < n; i++) Life.puffs.push({ x: p.x + rnd(-3, 3) + (riding ? rnd(-8, 8) : 0), y: p.y - 0.5, r: riding ? 1.6 : 1, life: 0.55, max: 0.55, vx: rnd(-4, 4) });
      }
      Life.lastStep = fr;
    }
    Life.puffs = Life.puffs.filter(function (u) { u.life -= dt; u.r += dt * 4; u.y -= dt * 3; u.x += u.vx * dt; return u.life > 0; });
    // chimney smoke from Uncle Saeed's house
    if (area.id === 'village' && Art.chimneyAt) {
      var house = area.objects.filter(function (o) { return o.t === 19; })[0];
      if (house && (Life.smokeT -= dt) <= 0) {
        Life.smokeT = 0.5;
        var c = Art.chimneyAt(house);
        Life.smoke.push({ x: c.x + rnd(-0.5, 0.5), y: c.y, r: 1.2, life: 3.4, max: 3.4, vx: rnd(2, 4.5) });
      }
    }
    Life.smoke = Life.smoke.filter(function (s) { s.life -= dt; s.x += s.vx * dt; s.y -= 6 * dt; s.r += dt * 1.5; return s.life > 0; });
    Life.clouds.forEach(function (c) { c.x += c.v * dt; if (c.x - c.r * 1.6 > W) { c.x = -c.r * 1.6; c.y = rnd(20, H - 20); } });
  };

  function day(minute) { return minute >= 6.5 * 60 && minute <= 18.5 * 60; }
  /* under the people and buildings: puddles in the rain */
  /* v1.8.1: are the high birds out? (daytime, no rain, no sandstorm) and where they are */
  Life.highOut = function (game) {
    var m = game.state && game.mode === 'play' ? game.state.minute : 16 * 60 + 50;
    return m >= 7 * 60 && m < 18 * 60 && !(game.state && (OD.Weather.rainy() || OD.Weather.is('sandstorm')));
  };
  Life.highPos = function (h) { return { x: h.cx + Math.cos(h.a) * h.r, y: h.cy + Math.sin(h.a) * h.r * 0.6 }; };
  Life.drawGround = function (ctx, game, t) {
    // the shadows of the birds circling high pass over the ground
    if (Life.high && Life.highOut(game)) {
      var B = OD.FAUNA.birds;
      Life.high.forEach(function (h, i) {
        var q = Life.highPos(h), off = B.shadow[0] + (B.shadow[1] - B.shadow[0]) * (i % 2);
        ctx.fillStyle = 'rgba(40,25,15,0.13)'; ctx.beginPath(); ctx.ellipse(q.x + off * 0.4, q.y + off, 5, 1.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(q.x + off * 0.4 - 7, q.y + off - 0.5, 14, 1);
      });
    }
    if (!OD.Weather.rainy()) return;
    Life.puddles.forEach(function (pd, i) {
      ctx.fillStyle = 'rgba(60,90,120,0.35)'; ctx.beginPath(); ctx.ellipse(pd.x, pd.y, pd.r, pd.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(170,205,225,0.35)'; ctx.fillRect(pd.x - pd.r * 0.5, pd.y - pd.r * 0.2, pd.r * 0.6, 0.5);
      var ph = (t * 1.4 + i * 0.37) % 1;
      ctx.strokeStyle = 'rgba(220,240,255,' + (0.5 * (1 - ph)).toFixed(2) + ')'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.ellipse(pd.x + (i % 3) - 1, pd.y, 0.5 + ph * pd.r * 0.7, (0.5 + ph * pd.r * 0.7) * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    });
  };
  /* above the people: birds, butterflies, dust, smoke, cloud shadows */
  Life.drawAir = function (ctx, game, t, minute) {
    var q = Art.q, f = Art.f;
    Life.puffs.forEach(function (u) {
      ctx.fillStyle = 'rgba(222,196,150,' + (0.55 * u.life / u.max).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(u.x, u.y, u.r, 0, Math.PI * 2); ctx.fill();
    });
    var SP = OD.Sprites && OD.Sprites.ready && OD.SPRITE_DATA.sheets.birds ? OD.Sprites : null;
    // v1.8.1: birds from the sprite sheet (sparrows, doves; a bird of prey circling high)
    if (SP) {
      Life.birds.forEach(function (b) {
        if (b.state === 'gone') return;
        var dir = b.dir > 0 ? 'right' : 'left', anim, f;
        if (b.state === 'ground') {
          var hop = b.hopT !== undefined && b.t - b.hopT < 0.25, peck = Math.sin(b.t * 2.2 + (b.ph || 0)) > 0.55;
          anim = b.kind + (peck && !hop ? '_peck_' : '_hop_') + dir; f = hop ? 1 : (peck ? Math.floor(b.t * 6) % 2 : 0);
          ctx.fillStyle = 'rgba(70,40,20,0.22)'; ctx.fillRect(Math.round(b.x) - 2, Math.round(b.y), 4, 1);
          SP.draw(ctx, 'birds', anim, f, b.x, b.y - (hop ? 1 : 0) + 1);
        } else SP.draw(ctx, 'birds', b.kind + '_fly_' + dir, Math.floor(b.t * 12), b.x, b.y + 1);
      });
      if (Life.high && Life.highOut(game)) Life.high.forEach(function (h) {
        var q = Life.highPos(h), dir = Math.sin(h.a) * h.sp > 0 ? 'left' : 'right';
        // v1.9.7/1.9.8: it circles HIGH above: drawn a little smaller and fainter (side view since 1.9.8)
        ctx.save(); ctx.globalAlpha = 0.9; ctx.translate(q.x, q.y); ctx.scale(0.8, 0.8);
        SP.draw(ctx, 'birds', Math.sin(t * 0.7 + h.r) > 0.85 ? 'kite_fly_' + dir : 'kite_glide_' + dir, Math.floor(t * 6), 0, 0);
        ctx.restore();
      });
    }
    else Life.birds.forEach(function (b) {
      if (b.state === 'gone') return;
      var x = Math.round(b.x * 2) / 2, y = Math.round(b.y * 2) / 2, dove = b.kind === 'dove';
      var body = dove ? '#c9c2b8' : '#8a6a4a', wing = dove ? '#a79e92' : '#6a4e34', d = b.dir;
      if (b.state === 'ground') {
        var peck = Math.sin(b.t * 5) > 0.7 ? 0.5 : 0;
        ctx.fillStyle = 'rgba(70,40,20,0.22)'; ctx.fillRect(x - 1.5, y + 0.5, 3, 0.5);
        f(ctx, x - 1.5, y - 1.5, 3, 1.5, body); f(ctx, x - 1, y - 1, 1.5, 0.5, wing);
        f(ctx, x + d * 1.2 - 0.25 + (d < 0 ? -0.5 : 0), y - 2 + peck, 1, 1, body); q(ctx, x + d * 2, y - 1.5 + peck, '#e8a040');
        q(ctx, x - d * 2, y - 1.5, wing);
      } else {
        var up = Math.sin(b.t * 22) > 0;
        f(ctx, x - 1, y - 0.5, 2, 1, body);
        if (up) { f(ctx, x - 2.5, y - 1.5, 1.5, 0.5, wing); f(ctx, x + 1, y - 1.5, 1.5, 0.5, wing); }
        else { f(ctx, x - 2.5, y + 0.5, 1.5, 0.5, wing); f(ctx, x + 1, y + 0.5, 1.5, 0.5, wing); }
      }
    });
    if (day(minute) && !OD.Weather.rainy() && !OD.Weather.is('sandstorm')) {
      Life.flies.forEach(function (b) {
        var x = b.hx + Math.sin(t * 0.8 + b.ph) * 7 + Math.sin(t * 2.1 + b.ph) * 2, y = b.hy - 5 + Math.cos(t * 1.1 + b.ph) * 4;
        x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2;
        var open = Math.sin(t * 16 + b.ph) > 0;
        if (open) { f(ctx, x - 1.5, y - 0.5, 1, 1, b.c); f(ctx, x + 0.5, y - 0.5, 1, 1, b.c); } else { f(ctx, x - 0.5, y - 1, 1, 0.5, b.c); }
        q(ctx, x, y, '#3a2a1a');
      });
    }
    Life.smoke.forEach(function (s) {
      ctx.fillStyle = 'rgba(205,200,195,' + (0.45 * s.life / s.max).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    });
    var w = OD.Weather.today && game.mode === 'play' ? OD.Weather.today() : 'sunny';
    if (day(minute) && (w === 'sunny' || w === 'hot' || w === 'drought' || game.mode !== 'play')) {
      Life.clouds.forEach(function (c) {
        var g = ctx.createRadialGradient(c.x, c.y, c.r * 0.2, c.x, c.y, c.r);
        g.addColorStop(0, 'rgba(40,30,70,0.13)'); g.addColorStop(1, 'rgba(40,30,70,0)');
        ctx.fillStyle = g; ctx.save(); ctx.translate(c.x, c.y); ctx.scale(1.6, 1); ctx.translate(-c.x, -c.y);
        ctx.fillRect(c.x - c.r, c.y - c.r, c.r * 2, c.r * 2); ctx.restore();
      });
    }
  };

  /* ---------- weather pictures ---------- */
  var drops = [];
  for (var i = 0; i < 160; i++) drops.push({ x: Math.random() * 360, y: Math.random() * 280, s: 0.7 + Math.random() * 0.6 });
  OD.Weather.draw = function (ctx, t, player) {
    var w = OD.Weather.today(), k, d;
    if (w === 'lightRain' || w === 'heavyRain') {
      var heavy = w === 'heavyRain', n = heavy ? 150 : 60;
      ctx.fillStyle = heavy ? 'rgba(40,62,96,0.20)' : 'rgba(90,112,144,0.10)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = heavy ? 'rgba(205,228,255,0.6)' : 'rgba(215,232,255,0.5)';
      for (k = 0; k < n; k++) {
        d = drops[k];
        var x = (d.x - t * 50 * d.s) % 360, y = (d.y + t * 240 * d.s) % 280;
        if (x < 0) x += 360;
        x = Math.round((x - 20) * 2) / 2; y = Math.round((y - 20) * 2) / 2;
        for (var sg = 0; sg < (heavy ? 5 : 3); sg++) ctx.fillRect(x - sg * 0.5, y + sg * 1.2, 0.5, 1.4);
      }
      // splashes on the ground
      ctx.strokeStyle = 'rgba(225,240,255,0.55)'; ctx.lineWidth = 0.5;
      for (k = 0; k < (heavy ? 18 : 8); k++) {
        var ph = (t * 2.2 + k * 0.31) % 1, cyc = Math.floor(t * 2.2 + k * 0.31);
        var sx = hash(k, cyc, 410) * W, sy = 20 + hash(cyc, k, 411) * (H - 30);
        ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.ellipse(sx, sy, 0.5 + ph * 2.5, 0.3 + ph * 1, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (w === 'sandstorm') {
      ctx.fillStyle = 'rgba(214,170,100,0.30)'; ctx.fillRect(0, 0, W, H);
      for (k = 0; k < 4; k++) {
        var by = ((k * 80 + t * 10) % 320) - 40, bx = Math.sin(t * 0.5 + k) * 30;
        var g = ctx.createLinearGradient(0, by, 0, by + 70);
        g.addColorStop(0, 'rgba(225,182,112,0)'); g.addColorStop(0.5, 'rgba(225,182,112,0.32)'); g.addColorStop(1, 'rgba(225,182,112,0)');
        ctx.fillStyle = g; ctx.fillRect(bx - 40, by, W + 80, 70);
      }
      ctx.fillStyle = 'rgba(244,214,156,0.75)';
      for (k = 0; k < 150; k++) {
        d = drops[k];
        var qx = (d.x + t * 190 * d.s) % 360 - 20, qy = (d.y + t * 18 * d.s + Math.sin(t * 3 + k) * 4) % 280 - 20;
        ctx.fillRect(Math.round(qx * 2) / 2, Math.round(qy * 2) / 2, k % 4 ? 1 : 3, 0.5);
      }
      if (player) {
        var gg = ctx.createRadialGradient(player.x, player.y - 8, 30, player.x, player.y - 8, 150);
        gg.addColorStop(0, 'rgba(200,150,80,0)'); gg.addColorStop(1, 'rgba(190,140,70,0.72)');
        ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
      }
    } else if (w === 'hot') {
      ctx.fillStyle = 'rgba(255,170,60,0.07)'; ctx.fillRect(0, 0, W, H);
    } else if (w === 'drought') {
      ctx.fillStyle = 'rgba(230,190,110,0.10)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(236,210,160,0.5)';
      for (k = 0; k < 24; k++) { d = drops[k]; ctx.fillRect(Math.round(((d.x + t * 12 * d.s) % 340 - 10) * 2) / 2, Math.round(((d.y + Math.sin(t + k) * 5) % 260 - 10) * 2) / 2, 0.5, 0.5); }
    }
  };

  /* ---------- light of the day ---------- */
  var KEYS = [[0, [62, 78, 146]], [330, [64, 80, 146]], [360, [150, 128, 172]], [390, [252, 196, 160]], [450, [255, 228, 200]], [600, [255, 252, 246]],
    [900, [255, 250, 240]], [990, [255, 230, 182]], [1065, [255, 196, 126]], [1125, [232, 150, 128]], [1175, [140, 120, 172]], [1245, [82, 98, 160]], [1560, [62, 78, 146]]];
  Life.grade = function (minute) {
    var m = Math.max(0, Math.min(1560, minute));
    for (var i = 1; i < KEYS.length; i++) {
      if (m <= KEYS[i][0]) {
        var a = KEYS[i - 1], b = KEYS[i], k = (m - a[0]) / (b[0] - a[0]);
        return [0, 1, 2].map(function (j) { return Math.round(a[1][j] + (b[1][j] - a[1][j]) * k); });
      }
    }
    return KEYS[KEYS.length - 1][1];
  };
  /* 0 in daylight .. 1 at night */
  Life.night = function (minute) { var c = Life.grade(minute), lum = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; return Math.max(0, Math.min(1, (235 - lum) / 140)); };
  function glow(ctx, x, y, r, a, col) {
    var g = ctx.createRadialGradient(x, y, 0.5, x, y, r);
    g.addColorStop(0, 'rgba(' + col + ',' + a.toFixed(3) + ')'); g.addColorStop(0.45, 'rgba(' + col + ',' + (a * 0.45).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  Life.drawLight = function (ctx, game, minute, t) {
    var c = Life.grade(minute), n = Life.night(minute);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgb(' + c.join(',') + ')'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    // golden hour / morning haze
    var gold = minute > 960 && minute < 1150 ? Math.sin(Math.PI * (minute - 960) / 190) : (minute > 380 && minute < 520 ? 0.5 * Math.sin(Math.PI * (minute - 380) / 140) : 0);
    if (gold > 0) { ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(255,170,80,' + (0.10 * gold).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
    if (n > 0.05) {
      ctx.globalCompositeOperation = 'lighter';
      Life.lights.concat(OD.World && OD.Map ? OD.World.extraLights(OD.Map, game.state) : []).forEach(function (l, i) {
        var fl = 0.92 + 0.08 * Math.sin(t * 9 + i * 2.1);
        glow(ctx, l.x, l.y, l.r, n * 0.55 * l.k * fl, '255,176,80');
        if (l.win) { ctx.fillStyle = 'rgba(255,214,120,' + (n * 0.8).toFixed(2) + ')'; ctx.fillRect(l.x - 2, l.y - 2, 4, 4); }
      });
      var p = game.player;
      if (p && game.mode === 'play' && !game.cutscene) glow(ctx, p.x, p.y - 8, 24, n * 0.22, '255,200,130');
      ctx.globalCompositeOperation = 'source-over';
      // stars along the top of the view (and a rare shooting star)
      if (n > 0.45 && !OD.Weather.rainy() && !OD.Weather.is('sandstorm')) {
        for (var i = 0; i < 26; i++) {
          var sx = Math.floor(hash(i, 1, 900) * W * 2) / 2, sy = Math.floor(hash(i, 2, 900) * 28) / 2;
          var tw = 0.5 + 0.5 * Math.sin(t * (1.5 + hash(i, 3, 900) * 2) + i);
          ctx.fillStyle = 'rgba(255,250,225,' + (n * tw).toFixed(2) + ')'; ctx.fillRect(sx, sy, 0.5, 0.5);
          if (i % 7 === 0 && tw > 0.8) { ctx.fillRect(sx - 0.5, sy, 1.5, 0.5); ctx.fillRect(sx, sy - 0.5, 0.5, 1.5); }
        }
        var sp = (t * 0.15) % 1;
        if (sp < 0.08) { var x0 = 40 + hash(Math.floor(t * 0.15), 1, 901) * 240; ctx.fillStyle = 'rgba(255,255,240,' + (n * (1 - sp / 0.08)).toFixed(2) + ')'; for (var j = 0; j < 6; j++) ctx.fillRect(x0 + sp * 400 - j, 4 + sp * 60 - j * 0.3, 0.5, 0.5); }
      }
    }
  };
})(window.OD);
