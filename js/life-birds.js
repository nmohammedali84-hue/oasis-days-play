/* Oasis Days — v1.9.4 "Ground, Trees & Birds": the birds come alive a little more.
 * Only for the eyes: nothing here changes the game.
 *   - a startled flock flies off together in a loose V behind the first bird
 *   - birds flying low throw a soft shadow on the ground under them (it fades as they climb)
 *   - a heron stands by the water (the falaj and the pool): it waits, strikes at the water,
 *     takes a few slow steps, and flies off with big wing beats when you come close; it comes
 *     back later somewhere else along the water. Not at night, not in rain or sandstorms.
 * The pictures are in the sprite sheet "birds" (tools/sprites/animals.js). */
(function (OD) {
  'use strict';
  var Life = OD.Life, TS = OD.TILE;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
  var HERON = { scare: 46, backAfter: [30, 60], fromHour: 6, toHour: 19 };
  Life.HERON = HERON;

  /* a spot on the bank: sand or grass right next to the falaj (never the spring) */
  function bankSpots(area) {
    var T = OD.MapT, out = [];
    for (var y = 2; y < area.h - 2; y++) for (var x = 2; x < area.w - 2; x++) {
      var t = area.get(x, y);
      if ((t !== T.SAND && t !== T.GRASS) || area.solid(x, y)) continue;
      [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (d) { if (area.get(x + d[0], y + d[1]) === T.WATER) out.push({ x: x * TS + 8 + d[0] * 5, y: y * TS + 11 + d[1] * 4, dir: d[0] < 0 ? -1 : 1 }); });
    }
    return out;
  }
  Life.bankSpots = bankSpots;
  function placeHeron(area, avoid) {
    var spots = bankSpots(area).filter(function (s) { return !avoid || dist(s, avoid) > 90; });
    if (!spots.length) return null;
    var s = spots[Math.floor(Math.random() * spots.length)];
    return { x: s.x, y: s.y, dir: s.dir, state: 'stand', t: 0, next: rnd(2, 5), act: 0 };
  }

  var reset0 = Life.reset;
  Life.reset = function (area) {
    reset0.apply(this, arguments);
    Life.heron = bankSpots(area).length ? placeHeron(area) : null;
    if (Life.heron) { Life.heron.state = 'gone'; Life.heron.back = 0.1; }     // it shows up on the next update if it is daytime
  };

  var update0 = Life.update;
  Life.update = function (dt, game) {
    var before = {};
    Life.birds.forEach(function (b, i) { before[i] = b.state; });
    update0.apply(this, arguments);
    var area = OD.Map; if (!area) return;
    // a flock that just took off flies together: a loose V behind its first bird
    var lead = {};
    Life.birds.forEach(function (b, i) {
      if (b.state !== 'fly') { b.lead = null; b.gy = null; return; }
      if (before[i] === 'ground' || b.gy === undefined || b.gy === null) {
        b.gy = b.y;                                                    // where it took off: its shadow stays on this ground line
        if (!lead[b.flock]) { lead[b.flock] = b; b.lead = null; b.rank = 0; }
        else {
          var L = lead[b.flock], n = (L.mates = (L.mates || 0) + 1), rank = Math.ceil(n / 2), side = n % 2 ? -1 : 1;
          b.lead = L; b.vx = L.vx * rnd(0.97, 1.03); b.vy = L.vy * rnd(0.97, 1.03); b.dir = L.dir;
          b.ox = -Math.sign(L.vx || 1) * rank * 8; b.oy = side * rank * 5;      // v1.9.5: smaller birds, a tighter V
        }
      }
      if (b.lead && b.lead.state === 'fly') {
        var k = Math.min(1, dt * 2.2);
        b.x += (b.lead.x + b.ox - b.x) * k; b.y += (b.lead.y + b.oy - b.y) * k;
      }
    });
    // the heron by the water
    var h = Life.heron, s = game.state, p = game.player, playing = game.mode === 'play' && s && !game.cutscene;
    if (!h) return;
    var hr = s && game.mode === 'play' ? s.minute / 60 : 16.8, hide = !!OD.Weather && s && (OD.Weather.rainy() || OD.Weather.is('sandstorm'));
    var out = hr < HERON.fromHour || hr >= HERON.toHour || hide;
    h.t += dt;
    if (h.state === 'gone') {
      if ((h.back -= dt) > 0 || out) { if (out) h.back = 5; return; }
      var n = placeHeron(area, playing ? p : null); if (!n) return;
      Object.assign(h, n); return;
    }
    if (h.state === 'fly') {
      h.x += h.vx * dt; h.y += h.vy * dt; h.vy -= 3 * dt;
      if (h.x < -30 || h.x > area.w * TS + 30 || h.y < -30) { h.state = 'gone'; h.back = rnd(HERON.backAfter[0], HERON.backAfter[1]); }
      return;
    }
    if ((playing && p && dist(p, h) < HERON.scare) || out) {          // up and away, with big slow wing beats
      h.state = 'fly'; h.gy = h.y; h.vx = (p && h.x < p.x ? -1 : 1) * rnd(38, 50); h.vy = -rnd(16, 24); h.dir = h.vx > 0 ? 1 : -1; h.t = 0;
      Life.heronFlights = (Life.heronFlights || 0) + 1;
      if (playing) OD.Audio.play('flap');
      return;
    }
    if (h.state === 'fish' && h.t - h.act > 0.7) h.state = 'stand';
    if (h.state === 'walk') { h.x += h.dir * 5 * dt; if (h.t - h.act > 1.2) h.state = 'stand'; }
    if (h.state === 'stand' && h.t > h.next) {
      var r = Math.random();
      h.act = h.t; h.next = h.t + rnd(2.5, 6);
      if (r < 0.55) h.state = 'fish';
      else if (r < 0.8) { h.state = 'walk'; if (Math.random() < 0.4) h.dir = -h.dir; }
      else h.dir = -h.dir;
    }
  };

  /* shadows on the ground: birds flying low, the heron standing */
  var ground0 = Life.drawGround;
  Life.drawGround = function (ctx, game, t) {
    function sh(x, y, rx, ry, a) { ctx.fillStyle = 'rgba(40,25,15,' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
    Life.birds.forEach(function (b) {
      if (b.state === 'ground') sh(Math.round(b.x) + 0.5, Math.round(b.y) + 0.5, 3.5, 1.1, 0.16);
      else if (b.state === 'fly' && b.gy !== null && b.gy !== undefined) {
        var alt = b.gy - b.y;
        if (alt < 60) sh(b.x + alt * 0.35, b.gy, 3.5, 1.1, 0.2 * (1 - alt / 60));
      }
    });
    var h = Life.heron;
    if (h && h.state !== 'gone') {
      if (h.state === 'fly') { var a = h.gy - h.y; if (a < 70) sh(h.x + a * 0.35, h.gy, 7, 1.8, 0.22 * (1 - a / 70)); }
      else sh(Math.round(h.x) + 1, Math.round(h.y), 5, 1.4, 0.22);
    }
    return ground0.apply(this, arguments);
  };
  var air0 = Life.drawAir;
  Life.drawAir = function (ctx, game, t, minute) {
    air0.apply(this, arguments);
    var h = Life.heron, SP = OD.Sprites && OD.Sprites.ready && OD.SPRITE_DATA.sheets.birds && OD.SPRITE_DATA.sheets.birds.anims.heron_stand_right ? OD.Sprites : null;
    if (!h || h.state === 'gone' || !SP) return;
    var dir = h.dir > 0 ? 'right' : 'left', anim, f;
    if (h.state === 'fly') { anim = 'heron_fly_' + dir; f = Math.floor(h.t * 8); }
    else if (h.state === 'fish') { anim = 'heron_fish_' + dir; f = Math.min(2, Math.floor((h.t - h.act) * 5)); }
    else if (h.state === 'walk') { anim = 'heron_walk_' + dir; f = Math.floor(h.t * 4); }
    else { anim = 'heron_stand_' + dir; f = Math.sin(h.t * 0.9) > 0.6 ? 1 : 0; }
    SP.draw(ctx, 'birds', anim, f, h.x, h.y + 1);
  };
})(window.OD);
