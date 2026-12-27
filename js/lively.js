/* Oasis Days — v2.8 "Lively People": small gestures that make the oasis feel alive (drawn on top of the sprites,
 * no new sprite sheets, nothing changes the game):
 *   WAVE       when a neighbour greets you (the "Good morning, ...!" bubble) they wave a hand for a moment
 *   LOOK       a neighbour standing idle turns to face you when you come close
 *   TEA        people sitting at the majlis lift a small cup of tea now and then (with a wisp of steam)
 *   LOOK ROUND the farmer, standing still for a while, glances left and right
 *   KIDS       the village children wave when you pass */
(function (OD) {
  'use strict';
  var L = OD.Lively = {}, Art = OD.Art, World = OD.World;
  L.WAVE_SECS = 1.8; L.NEAR = 40; L.LOOK_AFTER = 10;
  function now() { return OD.Game ? OD.Game.time || 0 : 0; }                // the game clock (sprites.js uses it too)
  function greeting(text) {
    var g = OD.GREETINGS || {};
    return Object.keys(g).some(function (k) { var pre = g[k].split('{name}')[0]; return pre && text.indexOf(pre) === 0; });
  }
  /* a greeting bubble starts a wave */
  var bubble0 = World.bubble;
  World.bubble = function (text, anchor, secs) {
    var r = bubble0.apply(this, arguments);
    if (anchor && typeof anchor === 'object' && greeting(String(text))) anchor.waveUntil = now() + L.WAVE_SECS;
    return r;
  };
  /* which way to face so you look at the farmer */
  L.faceTo = function (x, y, px, py) { var dx = px - x, dy = py - y; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); };
  /* the farmer's glance: after LOOK_AFTER seconds standing still, look left / right for a moment every 6 s */
  L.lookDir = function (idleFor, facing) {
    if (idleFor < L.LOOK_AFTER) return facing;
    var k = (idleFor - L.LOOK_AFTER) % 6;
    if (k > 1.3) return facing;
    return Math.floor((idleFor - L.LOOK_AFTER) / 6) % 2 ? 'left' : 'right';
  };

  /* a raised arm from the shoulder (sx, sy) with the hand waving side to side */
  function hand(ctx, sx, sy, t, skin, side) {
    var sw = Math.sin(t * 9) * 2.4, hx = sx + side * 1.5 + sw, hy = sy - 10;                 // the forearm up above the shoulder, swinging
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#3b2a1e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(hx, hy + 2); ctx.stroke();
    ctx.strokeStyle = skin; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(hx, hy + 2); ctx.stroke();
    ctx.fillStyle = '#3b2a1e'; ctx.beginPath(); ctx.arc(hx, hy, 2.6, 0, 7); ctx.fill();
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(hx, hy, 1.9, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(hx - 1, hy - 1.2, 1, 1);          // a soft round palm
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; var mx = hx + (sw > 0 ? 3.5 : -4.5);               // motion lines
    ctx.fillRect(mx, hy - 2, 1, 1); ctx.fillRect(mx + (sw > 0 ? 0.8 : -0.8), hy, 1, 1); ctx.fillRect(mx, hy + 2, 1, 1);
  }
  function cup(ctx, x, y, t, k) {
    var lift = Math.max(0, Math.sin(Math.min(1, k) * Math.PI)) * 4;                           // raised to the mouth and back
    ctx.fillStyle = '#3b2a1e'; ctx.fillRect(x - 2.5, y - lift - 2.5, 5, 5.5);
    ctx.fillStyle = '#f6efe2'; ctx.fillRect(x - 2, y - lift - 2, 4, 4.5);
    ctx.fillStyle = '#c8783a'; ctx.fillRect(x - 2, y - lift - 2, 4, 1);                            // golden tea
    ctx.fillStyle = '#3b2a1e'; ctx.fillRect(x + 2.5, y - lift - 1, 1.2, 2);                         // the handle
    for (var i = 0; i < 3; i++) { var a = (t * 1.5 + i * 0.33) % 1; ctx.fillStyle = 'rgba(255,255,250,' + (0.95 * (1 - a * 0.7)).toFixed(2) + ')'; ctx.fillRect(x - 0.8 + Math.sin(t * 4 + i * 2) * 1.2, y - lift - 4 - a * 6, 1.8, 1.8); }   // rising steam
  }
  var human0 = Art.human;
  Art.human = function (ctx, x, y, who, facing, frame, pose, t, actT) {
    var G = OD.Game, P = G && G.player, p = World.people && World.people[who];
    // LOOK: idle and close -> face the farmer
    var waving = p && p.waveUntil > now() && pose !== 'sit' && frame < 0;          // only while standing, facing you
    if (P && frame < 0 && !pose && (waving || Math.hypot(P.x - x, P.y - y) < L.NEAR)) facing = L.faceTo(x, y, P.x, P.y);
    human0.call(this, ctx, x, y, who, facing, frame, pose, t, actT);
    var tm = now(), skin = /kid/.test(who) ? '#d8a070' : '#c8865a';
    if (waving) { var side = facing === 'left' ? -1 : 1; hand(ctx, x + side * 4, y - 15, tm, skin, side); }
    // TEA at the majlis: a sip every few seconds (each person on their own rhythm)
    if (pose === 'sit') { var ph = (tm + (who.length * 1.7)) % 6; if (ph < 2) cup(ctx, x + 5, y - 11, tm, ph / 2); }
  };
  /* MAJLIS: every guest has a fixed, spaced seat on the rug (the old seats put people on top of each other) */
  // v2.8.2: a front row along the rug's front edge (19 px apart) and a back row 28 px behind, set between them,
  // so no guest ever sits right in front of another
  L.SEATS = [[7.1, 12.2], [8.3, 12.2], [9.5, 12.2], [10.7, 12.2], [7.7, 10.45], [8.9, 10.45], [10.1, 10.45]];
  var entry0 = World.entry;
  World.entry = function (s, id, hour) {
    var e = entry0.apply(this, arguments);
    if (e && e.act === 'majlis' && e.area === 'village') {
      // v3.4.2: seats go to the guests who are there at this hour, in order, so no two ever share one
      // (11 people over 7 seats by plain index gave Hessa and Khalid the same seat)
      var args = arguments, guests = (World.ALL || []).filter(function (g) { var q = g === id ? e : entry0.call(World, s, g, hour); return q && q.act === 'majlis' && q.area === 'village'; });
      var k = Math.max(0, guests.indexOf(id)), seat = L.SEATS[k % L.SEATS.length], row = Math.floor(k / L.SEATS.length);
      e = { area: e.area, x: seat[0] + row * 0.6, y: seat[1] + row * 0.5, act: 'majlis' };
    }
    return e;
  };
  /* nobody stands on top of somebody else: two people standing closer than SPACE gently step apart.
   * v4.5: only when both stand still. Pushing a walker back stopped two people who met head-on for good. */
  L.SPACE = 9;
  function spread(area) {
    var list = (World.ALL || []).map(function (id) { return World.people[id]; }).filter(function (p) { return p && p.visible && p.area === area && p.act !== 'majlis'; });
    for (var i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++) {
      var a = list[i], b = list[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (a.moving || b.moving) continue;
      if (d < L.SPACE) { if (d < 0.01) { dx = 1; dy = 0; d = 1; } var push = (L.SPACE - d) / 2; a.x -= dx / d * push; a.y -= dy / d * push * 0.5; b.x += dx / d * push; b.y += dy / d * push * 0.5; }
    }
  }
  L.spread = spread;
  /* KIDS wave as you pass (they have no greeting bubble) */
  var upd0 = World.update;
  if (upd0) World.update = function (dt, game) {
    var r = upd0.apply(this, arguments), P = game && game.player, tm = now();
    if (OD.Map) spread(OD.Map.id);
    if (P && World.kids) World.kids.forEach(function (k) {
      if (!k.on) return;
      var d = Math.hypot(k.x - P.x, k.y - P.y);
      if (d < 36 && !(k.wavedAt > tm - 20)) { k.wavedAt = tm; k.waveUntil = tm + L.WAVE_SECS; }
    });
    return r;
  };
  var spr0 = World.sprites;
  World.sprites = function (ctx, area, t, push) {
    spr0.apply(this, arguments);
    var tm = now();
    (World.kids || []).forEach(function (k) { if (k.on && k.waveUntil > tm) push(k.y + 0.1, function () { hand(ctx, k.x + 4, k.y - 11, tm, '#d8a070', 1); }); });
  };
  /* LOOK ROUND: the farmer standing still glances around */
  var player0 = Art.player;
  Art.player = function (ctx, x, y, facing, walkFrame, held, actT) {
    var P = OD.Game && OD.Game.player;
    if (P && walkFrame < 0 && !(actT > 0) && !P.sleeping && P.idleSince !== undefined && !(OD.UI && OD.UI.isOpen && OD.UI.isOpen())) facing = L.lookDir(now() - P.idleSince, facing);
    return player0.call(this, ctx, x, y, facing, walkFrame, held, actT);
  };
})(window.OD);
