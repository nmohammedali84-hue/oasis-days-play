/* Oasis Days — v1.3 "Living Oasis" art, part 2: people, Mezyona, portraits and the logo.
 * Original pixel art drawn in code on a fine grid (1 fine pixel = 0.5 world units).
 *
 *   Art.human(ctx, x, y, who, facing, frame, pose, t)
 *     x, y   = feet (bottom centre); facing up / down / left / right
 *     frame  = 0..3 walk cycle, or -1 standing (idle breathing)
 *     pose   = null | 'hoe' | 'water' | 'reach' (+ the tool swing time in OD.Art.actT)
 *   Looks of every person are in LOOKS below (colours of robe, headcloth, skin, beard...).
 *   Art.camel(ctx, x, y, facing, frame, opts): walks, sits and chews when resting.
 *   Art.portrait(ctx, who): the faces in the talk windows (drawn on a 48 x 48 grid).
 *   Art.drawLogo(canvas): the "Oasis Days" title logo. */
(function (OD) {
  'use strict';
  var Art = OD.Art;
  function now() { return OD.Game ? OD.Game.time : 0; }

  var LOOKS = {
    player: { robe: '#f3efe4', robeS: '#d6cfbf', robeD: '#b3aa96', head: 'ghutra', cloth: '#ffffff', clothS: '#d9d4c8', agal: '#1d1a18', skin: '#c68a5a', skinS: '#9e6840', beard: 'short', beardC: '#3a2a1e', sandal: '#7a4a26' },
    saeed: { robe: '#ece4d2', robeS: '#cdc2aa', robeD: '#ad9f84', head: 'shemagh', cloth: '#f3f0ea', clothS: '#d6d0c4', check: '#b8322a', agal: '#1d1a18', skin: '#b47c52', skinS: '#8a5a36', beard: 'long', beardC: '#efebe3', sandal: '#6a3e20' },
    hessa: { robe: '#2a8c8a', robeS: '#1f6e6c', robeD: '#175654', trim: '#e8b84a', head: 'shayla', cloth: '#e86f8a', clothS: '#c24f6c', skin: '#c68a5a', skinS: '#9e6840', sandal: '#7a4a26', small: true },
    rashid: { robe: '#cba16a', robeS: '#a98050', robeD: '#8a6640', vest: '#6b3e23', head: 'turban', cloth: '#2c3e8f', clothS: '#1d2a66', skin: '#a8703f', skinS: '#80522a', beard: 'full', beardC: '#2a1c12', sandal: '#5a3a1e' },
    khalfan: { robe: '#e6e0d0', robeS: '#c6bea9', robeD: '#a69c86', bisht: '#7a5a3a', bishtS: '#5a4129', trim: '#d9a441', head: 'ghutra', cloth: '#f0ece2', clothS: '#cfc9bb', agal: '#3a3530', skin: '#b07a50', skinS: '#86562f', beard: 'long', beardC: '#d2cdc3', sandal: '#5a3a1e', stick: true },
    obaid: { robe: '#8f8a7e', robeS: '#737064', robeD: '#5c5950', apron: '#6b4a2a', apronS: '#4b3219', head: 'cap', cloth: '#4a3a2a', clothS: '#2f251a', skin: '#a8703f', skinS: '#80522a', beard: 'full', beardC: '#1e1610', sandal: '#4a2e18' }
  };
  Art.LOOKS = LOOKS;

  /* the tool swing time for the player's action pose (set by Art.player) */
  var actNow = 0;

  /* ---------- people ---------- */
  Art.human = function (ctx, x, y, who, facing, frame, pose, t, actT) {
    var keepAct = actNow;
    if (actT !== undefined) actNow = actT;      // tool swing time for villagers working their fields
    var L = LOOKS[who] || LOOKS.player, side = facing === 'left' || facing === 'right';
    t = t === undefined ? now() : t;
    var ox = Math.round(x * 2) / 2 - 6, oy = Math.round(y * 2) / 2 - 16 + (L.small ? 1.5 : 0);
    var flip = facing === 'left';
    function R(fx, fy, fw, fh, c) {
      ctx.fillStyle = c;
      if (flip) ctx.fillRect(ox + (24 - fx - fw) / 2, oy + fy / 2, fw / 2, fh / 2);
      else ctx.fillRect(ox + fx / 2, oy + fy / 2, fw / 2, fh / 2);
    }
    var walking = frame >= 0, crouch = pose === 'reach' ? 3 : (pose === 'sit' ? 6 : 0), sit = pose === 'sit';
    // body bob: walking frames 1 and 3 lift; idle breathing lifts now and then
    var b = walking ? (frame % 2 ? -1 : 0) : (Math.sin(t * 2.3 + x * 0.7) > 0.55 ? -1 : 0);
    b += crouch;
    // shadow
    var shk = ctx.canvas && ctx.canvas.id === 'view' && OD.Golden && OD.Golden.shadowK ? OD.Golden.shadowK() : 1;   // v2.2 long in the golden hour
    ctx.fillStyle = 'rgba(70,40,20,0.28)'; ctx.beginPath(); ctx.ellipse(x + 0.6 + 4.6 * (shk - 1) * 0.85, y - 0.4, 4.6 * shk, 1.4, 0, 0, Math.PI * 2); ctx.fill();
    if (L.small) { ctx.save(); ctx.translate(x, y); ctx.scale(0.9, 0.9); ctx.translate(-x, -y); }

    if (!side) {
      // ---- front / back ----
      var up = facing === 'up';
      // feet (sandals)
      var lift1 = walking ? [-1, 1, 0, 0][frame] : 0, lift2 = walking ? [0, 0, -1, 1][frame] : 0;   // 4 different steps
      if (!sit) {
        R(7, 30 - lift1, 3, 2, L.sandal); R(14, 30 - lift2, 3, 2, L.sandal);
        R(7.5, 30 - lift1, 2, 1, L.skin); R(14.5, 30 - lift2, 2, 1, L.skin);
      }
      // robe
      R(6, 13 + b, 12, 17 - b, L.robe); R(5, 25, 14, 5, L.robe);
      R(15, 13 + b, 3, 17 - b, L.robeS); R(16, 25, 3, 5, L.robeS);
      R(5, 29, 14, 1, L.robeD); R(6, 13 + b, 1, 12, '#ffffff22');
      if (L.trim) { R(5, 27, 14, 1, L.trim); if (!up && !L.bisht) R(6, 19 + b, 12, 1, L.trim); }
      if (L.vest && !up) { R(6, 14 + b, 4, 9, L.vest); R(14, 14 + b, 4, 9, L.vest); }
      if (L.vest && up) R(6, 14 + b, 12, 9, L.vest);
      if (L.apron && !up) { R(8, 18 + b, 8, 11, L.apron); R(14, 18 + b, 2, 11, L.apronS); R(8, 18 + b, 8, 1, '#8a6a44'); }
      if (L.bisht) { R(5, 13 + b, 4, 16 - b, L.bisht); R(15, 13 + b, 4, 16 - b, L.bishtS); if (!up) { R(8.5, 13 + b, 1, 16, L.trim); R(14.5, 13 + b, 1, 16, L.trim); } else R(5, 13 + b, 14, 16 - b, L.bisht); }
      if (!up && !L.trim && !L.apron && !L.vest && !L.bisht) { R(11.5, 15 + b, 1, 6, L.robeS); R(11, 21 + b, 2, 1, L.robeD); }
      // arms (swing while walking)
      var sw = walking ? [1, 2, -1, -2][frame] : 0;
      var armA = pose === 'water' || pose === 'hoe' || pose === 'reach';
      if (!armA) {
        R(3.5, 14 + b + sw, 2.5, 8, L.robe); R(18, 14 + b - sw, 2.5, 8, L.robeS);
        R(3.5, 22 + b + sw, 2.5, 2, L.skin); R(18, 22 + b - sw, 2.5, 2, L.skinS);
      }
      // head
      var hy = b;
      if (L.head === 'turban') {
        R(7, 4 + hy, 10, 8, L.skin); R(15, 4 + hy, 2, 8, L.skinS);
        R(5.5, 0 + hy, 13, 5, L.cloth); R(6, 1.5 + hy, 12, 1, L.clothS); R(6, 3.5 + hy, 12, 1, L.clothS); R(5.5, 0 + hy, 13, 1, '#5468b8');
        if (up) R(7, 4 + hy, 10, 8, L.beardC);
      } else if (L.head === 'cap') {
        R(7, 3 + hy, 10, 9, L.skin); R(15, 3 + hy, 2, 9, L.skinS);
        R(6.5, 1 + hy, 11, 4, L.cloth); R(6.5, 1 + hy, 11, 1, '#6a5640'); R(6.5, 4.5 + hy, 11, 0.5, L.clothS);
        R(6.5, 5 + hy, 1, 4, L.beardC); R(16.5, 5 + hy, 1, 4, L.beardC);
        if (up) R(7, 3 + hy, 10, 9, L.beardC);
      } else {
        // ghutra / shemagh / shayla: cloth over the head and down to the shoulders
        R(6, 1 + hy, 12, 12, L.cloth); R(5, 9 + hy, 14, 5, L.cloth); R(15.5, 2 + hy, 2.5, 12, L.clothS); R(17, 9 + hy, 2, 5, L.clothS);
        if (L.check) for (var ci = 0; ci < 6; ci++) for (var cj = 0; cj < 6; cj++) if ((ci + cj) % 2 === 0) R(6.5 + ci * 2, 1.5 + hy + cj * 2, 1, 1, L.check);
        if (!up) { R(8, 4 + hy, 8, 8, L.skin); R(14, 4 + hy, 2, 8, L.skinS); }
        if (L.agal) { R(6, 2 + hy, 12, 1.5, L.agal); R(6.5, 2 + hy, 1, 0.5, '#5a5550'); }
      }
      if (!up) {
        // face
        var ey = (L.head === 'turban' ? 7 : (L.head === 'cap' ? 7 : 7)) + hy;
        var blink = Math.sin(t * 1.3 + x) > 0.97;
        R(9, ey - 1, 2, 0.5, L.skinS); R(13, ey - 1, 2, 0.5, L.skinS);
        if (!blink) { R(9.5, ey, 1, 1, '#2a1a10'); R(13.5, ey, 1, 1, '#2a1a10'); } else { R(9, ey + 0.5, 2, 0.5, '#2a1a10'); R(13, ey + 0.5, 2, 0.5, '#2a1a10'); }
        R(11.5, ey + 1, 1, 1.5, L.skinS);
        if (L.beard === 'short') { R(9, ey + 3, 6, 1.5, L.beardC); R(9.5, ey + 2.5, 5, 0.5, L.beardC); R(11, ey + 3, 2, 0.5, '#7a3a2a'); }
        else if (L.beard === 'full') { R(8, ey + 2, 8, 3.5, L.beardC); R(11, ey + 2.5, 2, 0.5, '#7a3a2a'); }
        else if (L.beard === 'long') { R(8, ey + 2, 8, 5, L.beardC); R(9, ey + 7, 6, 1.5, L.beardC); R(11, ey + 2.5, 2, 0.5, '#9a5a4a'); }
        else R(11, ey + 3, 2, 0.5, '#9a4a3a');
      }
      // tools in the hands (front view)
      drawToolFront(R, pose, L, b, up, t);
    } else {
      // ---- side view (drawn facing right; left is mirrored) ----
      var st = walking ? [1, 2, -1, -2][frame] : 0;
      // legs / feet stride
      if (!sit) {
        R(8 - st, 30, 3, 2, L.sandal); R(13 + st, 30, 3, 2, L.sandal);
        R(8.5 - st, 30, 2, 1, L.skin); R(13.5 + st, 30, 2, 1, L.skin);
      }
      // robe (narrower), slight flare at the hem following the stride
      R(8, 13 + b, 9, 17 - b, L.robe); R(7 - Math.max(0, st) * 0.5, 25, 11 + Math.abs(st) * 0.5, 5, L.robe);
      R(8, 13 + b, 2, 17 - b, L.robeS); R(7, 29, 11, 1, L.robeD);
      if (L.trim) R(7, 27, 11, 1, L.trim);
      if (L.apron) { R(14, 18 + b, 3, 11, L.apron); }
      if (L.vest) R(9, 14 + b, 7, 9, L.vest);
      if (L.bisht) { R(7, 13 + b, 6, 16 - b, L.bisht); R(12.5, 13 + b, 0.5, 16, L.trim); }
      // head
      if (L.head === 'turban') {
        R(10, 4 + b, 7, 8, L.skin); R(8.5, 0 + b, 10, 5, L.cloth); R(8.5, 1.5 + b, 10, 1, L.clothS); R(7, 4 + b, 3, 5, L.cloth);
      } else if (L.head === 'cap') {
        R(10, 3 + b, 7, 9, L.skin); R(9, 1 + b, 9, 4, L.cloth); R(9, 5 + b, 2, 5, L.beardC);
      } else {
        R(9, 1 + b, 9, 11, L.cloth); R(6, 6 + b, 5, 10, L.cloth); R(6, 6 + b, 2, 10, L.clothS);
        R(12, 4 + b, 5.5, 8, L.skin);
        if (L.check) for (var ck = 0; ck < 5; ck++) R(9.5 + ck * 2, 1.5 + b + (ck % 2) * 2, 1, 1, L.check);
        if (L.agal) R(9, 2 + b, 9, 1.5, L.agal);
      }
      var sy = 7 + b;
      R(15, sy, 1, 1, Math.sin(t * 1.3 + x) > 0.97 ? L.skin : '#2a1a10'); R(14.5, sy - 1, 2, 0.5, L.skinS);
      R(17.5, sy + 1, 1, 1.5, L.skin);
      if (L.beard === 'short') R(13, sy + 3, 4, 1.5, L.beardC);
      else if (L.beard === 'full') R(12.5, sy + 2, 5, 3.5, L.beardC);
      else if (L.beard === 'long') { R(12.5, sy + 2, 5, 5, L.beardC); R(13, sy + 7, 3, 1.5, L.beardC); }
      // arm (swinging)
      var asw = walking ? [1, 2, -1, -2][frame] : 0;
      if (!pose || sit) { R(11 + asw * 0.5, 14 + b, 3, 8, L.robeS); R(11.5 + asw, 21 + b, 2.5, 2, L.skin); }
      drawToolSide(R, pose, L, b, t);
    }
    if (L.stick) { R(side ? 19 : 19.5, 9 + b, 1, 23 - b, '#6e4a28'); R(side ? 18.5 : 19, 8 + b, 2, 1.5, '#8a6236'); }
    if (L.small) ctx.restore();
    actNow = keepAct;
  };

  /* the player's tool in front view: hoe on the shoulder, can in the hand, or the action pose */
  function drawToolFront(R, pose, L, b, up, t) {
    var held = Art.heldNow, p = 1 - actNow;
    if (pose === 'hoe') {
      if (p < 0.45) {        // raised above the head
        R(4, 9 + b, 2.5, 6, L.robe); R(17.5, 9 + b, 2.5, 6, L.robeS); R(5, 6 + b, 2.5, 2, L.skin); R(16.5, 6 + b, 2.5, 2, L.skin);
        R(11.5, -6 + b, 1, 14, '#8a5a2e'); R(9, -7 + b, 6, 2, '#8e8e94'); R(9, -7 + b, 6, 0.5, '#c8c8cc');
      } else {               // struck into the ground in front
        R(6, 15 + b, 3, 8, L.robe); R(15, 15 + b, 3, 8, L.robeS); R(8, 22 + b, 3, 2, L.skin); R(13, 22 + b, 3, 2, L.skin);
        R(11.5, 21 + b, 1, 13, '#8a5a2e'); R(8.5, 33, 7, 2, '#8e8e94'); R(8.5, 33, 7, 0.5, '#c8c8cc');
      }
      return;
    }
    if (pose === 'water') {
      R(5, 15 + b, 3, 6, L.robe); R(16, 15 + b, 3, 6, L.robeS); R(7, 20 + b, 3, 2, L.skin); R(14, 20 + b, 3, 2, L.skin);
      if (!up) {
        R(8, 19 + b, 9, 6, '#2f8a9a'); R(8, 19 + b, 9, 1, '#5fc0cc'); R(16, 21 + b, 4, 1, '#2f8a9a'); R(19, 22 + b, 1, 1, '#2f8a9a');
        for (var d = 0; d < 4; d++) { var dy = (t * 30 + d * 3) % 10; R(19.5, 24 + b + dy, 1, 1.5, '#9adcf0'); }
      }
      return;
    }
    if (pose === 'reach') {
      R(5, 16 + b, 3, 6, L.robe); R(16, 16 + b, 3, 6, L.robeS); R(7, 22 + b, 3, 2, L.skin); R(14, 22 + b, 3, 2, L.skin);
      return;
    }
    if (held === 'hoe') { R(17, 4 + b, 1, 16, '#8a5a2e'); R(15.5, 3 + b, 4, 1.5, '#8e8e94'); }
    else if (held === 'can' && !up) { R(18.5, 21 + b, 4, 3.5, '#2f8a9a'); R(18.5, 21 + b, 4, 0.5, '#5fc0cc'); R(22, 21.5 + b, 1.5, 0.5, '#2f8a9a'); }
  }
  function drawToolSide(R, pose, L, b, t) {
    var held = Art.heldNow, p = 1 - actNow;
    if (pose === 'hoe') {
      if (p < 0.45) { R(11, 8 + b, 3, 7, L.robeS); R(11.5, 6 + b, 2.5, 2, L.skin); R(12, -5 + b, 1, 13, '#8a5a2e'); R(8, -6 + b, 5, 2, '#8e8e94'); }
      else { R(13, 15 + b, 6, 3, L.robeS); R(18, 16 + b, 2, 2, L.skin); R(19, 16 + b, 1, 14, '#8a5a2e'); R(19, 30 + b, 5, 2, '#8e8e94'); R(19, 30 + b, 5, 0.5, '#c8c8cc'); }
      return;
    }
    if (pose === 'water') {
      R(13, 15 + b, 5, 3, L.robeS); R(17, 16 + b, 2, 2, L.skin);
      R(17, 16 + b, 6, 5, '#2f8a9a'); R(17, 16 + b, 6, 1, '#5fc0cc'); R(22.5, 18 + b, 1.5, 1, '#2f8a9a');
      for (var d = 0; d < 4; d++) { var dy = (t * 30 + d * 3) % 9; R(23.5, 20 + b + dy, 1, 1.5, '#9adcf0'); }
      return;
    }
    if (pose === 'reach') { R(12, 16 + b, 6, 3, L.robeS); R(17, 18 + b, 2.5, 2.5, L.skin); return; }
    if (held === 'hoe') { R(10, 3 + b, 1, 17, '#8a5a2e'); R(8, 2 + b, 4, 1.5, '#8e8e94'); }
    else if (held === 'can') { R(12, 21 + b, 4, 3.5, '#2f8a9a'); R(12, 21 + b, 4, 0.5, '#5fc0cc'); }
  }

  Art.player = function (ctx, x, y, facing, walkFrame, held, actT) {
    actNow = actT || 0; Art.heldNow = held;
    var pose = null;
    if (actNow > 0) pose = held === 'hoe' ? 'hoe' : (held === 'can' ? 'water' : 'reach');
    var s = OD.Game && OD.Game.state;
    Art.human(ctx, x, y, 'player', facing, walkFrame, pose, now());
    Art.heldNow = null; actNow = 0;
    void s;
  };
  Art.hessa = function (ctx, x, y, t) { Art.human(ctx, x, y, 'hessa', 'down', -1, null, t); };
  Art.rashid = function (ctx, x, y, t) { Art.human(ctx, x, y, 'rashid', 'down', -1, null, t); };
  Art.khalfan = function (ctx, x, y, t) { Art.human(ctx, x, y, 'khalfan', 'down', -1, null, t); };
  Art.obaid = function (ctx, x, y, t) { Art.human(ctx, x, y, 'obaid', 'down', -1, null, t); };

  /* the farmer sitting on the camel (side view), seat = the saddle on her hump */
  Art.rider = function (ctx, x, y, facing) {
    var L = LOOKS.player, t = now(), flip = facing === 'left';
    var bob = (OD.Game && OD.Game.player && OD.Game.player.moving) ? (Math.floor(t * 8) % 2 ? -0.5 : 0) : 0;
    var ox = x - 6 + (flip ? 1 : -1), oy = y - 33 + bob;
    function R(fx, fy, fw, fh, c) { ctx.fillStyle = c; if (flip) ctx.fillRect(ox + (24 - fx - fw) / 2, oy + fy / 2, fw / 2, fh / 2); else ctx.fillRect(ox + fx / 2, oy + fy / 2, fw / 2, fh / 2); }
    R(8, 13, 9, 9, L.robe); R(8, 13, 2, 9, L.robeS);              // body
    R(10, 21, 8, 3, L.robe); R(15, 23, 3, 6, L.robe); R(15, 29, 3, 1.5, L.sandal);   // leg over the side
    R(9, 1, 9, 11, L.cloth); R(6, 6, 5, 9, L.cloth); R(6, 6, 2, 9, L.clothS); R(12, 4, 5.5, 8, L.skin); R(9, 2, 9, 1.5, L.agal);
    R(15, 7, 1, 1, '#2a1a10'); R(17.5, 8, 1, 1.5, L.skin); R(13, 10, 4, 1.5, L.beardC);
    R(12, 14, 3, 6, L.robeS); R(14, 19, 4, 1.5, L.skin); R(17, 19.5, 6, 0.5, '#7a4a26');   // arm holding the rein
  };

  /* ---------- Mezyona: side view; walks, sits and chews when resting ---------- */
  var CAM = { body: '#c8975a', light: '#e3bb80', shade: '#a77641', dark: '#7c5530', hoof: '#4e3420', eye: '#1e140c', muzzle: '#d9b48a' };
  Art.camel = function (ctx, x, y, facing, frame, opts) {
    opts = opts || {};
    var t = opts.t !== undefined ? opts.t : now(), flip = facing === 'left' || facing === 'up';
    var idle = opts.idle || 0, sit = !!opts.sit || (idle > 6 && !opts.rider), chew = sit || idle > 2.5;
    var walking = frame > 0 || (opts.moving);
    var ox = Math.round(x * 2) / 2 - 15, oy = Math.round(y * 2) / 2 - 25;
    function R(fx, fy, fw, fh, c) { ctx.fillStyle = c; if (flip) ctx.fillRect(ox + (60 - fx - fw) / 2, oy + fy / 2, fw / 2, fh / 2); else ctx.fillRect(ox + fx / 2, oy + fy / 2, fw / 2, fh / 2); }
    ctx.fillStyle = 'rgba(70,40,20,0.26)'; ctx.beginPath(); ctx.ellipse(x + 1, y - 0.5, 12, 2, 0, 0, Math.PI * 2); ctx.fill();
    var dy = sit ? 12 : 0, bob = walking && (frame % 2) ? -1 : 0;
    var breathe = !walking && Math.sin(t * 1.8) > 0.4 ? -0.5 : 0;
    // legs
    if (!sit) {
      var k = walking ? [1, 3, -1, -3][frame] : 0;
      var legs = [[14, -k, CAM.dark], [21, k, CAM.shade], [39, k, CAM.dark], [45, -k, CAM.shade]];
      legs.forEach(function (lg, i) {
        var lx = lg[0], kk = lg[1], c = lg[2], lift = walking && kk > 0 ? 1 : 0;
        R(lx, 30, 3, 8, c); R(lx + kk * 0.5 - 0.5, 37 - lift, 4, 2, c); R(lx + kk, 38 - lift, 2.5, 9, c);
        R(lx + kk - 0.5, 46 - lift, 4, 2, CAM.hoof);
        if (i % 2) R(lx, 30, 1, 7, CAM.light);
      });
    } else {
      R(11, 41, 12, 5, CAM.shade); R(36, 41, 12, 5, CAM.shade); R(11, 41, 12, 1, CAM.body); R(36, 41, 12, 1, CAM.body);
      R(9, 45, 6, 2, CAM.hoof); R(46, 45, 6, 2, CAM.hoof);
    }
    var by = dy + bob + breathe;
    // tail
    var tw = Math.sin(t * 3) > 0 ? 1 : 0;
    R(8 - tw, 20 + by, 2, 8, CAM.shade); R(7 - tw, 27 + by, 3, 3, CAM.dark);
    // body
    R(12, 18 + by, 33, 13, CAM.body); R(10, 21 + by, 37, 8, CAM.body); R(16, 30 + by, 24, 3, CAM.body);
    R(12, 18 + by, 30, 2, CAM.light); R(10, 21 + by, 2, 6, CAM.light);
    R(16, 31 + by, 26, 2, CAM.shade); R(43, 21 + by, 4, 8, CAM.shade);
    // hump
    R(20, 9 + by, 15, 10, CAM.body); R(22, 7 + by, 11, 3, CAM.body); R(24, 6 + by, 7, 2, CAM.body);
    R(22, 7 + by, 6, 2, CAM.light); R(20, 9 + by, 2, 6, CAM.light); R(33, 10 + by, 2, 8, CAM.shade);
    // blanket (saddle) with a Sadu band and tassels
    var bl = opts.blanket || '#a8322a';
    R(18, 10 + by, 19, 12, bl); R(18, 10 + by, 19, 1, '#ffffff44');
    for (var s = 0; s < 9; s++) { R(19 + s * 2, 14 + by, 1, 1, s % 2 ? '#f0e6d0' : '#1e1a18'); R(20 + s * 2, 15 + by, 1, 1, s % 2 ? '#1e1a18' : '#f0e6d0'); }
    R(18, 17 + by, 19, 1, '#d9a441');
    for (var tz = 0; tz < 5; tz++) R(19 + tz * 4, 22 + by, 1, 2 + (tz % 2), '#d9a441');
    if (opts.bags) { R(21, 20 + by, 13, 8, '#7a4a26'); R(21, 20 + by, 13, 1, '#a06a3a'); for (var bg = 0; bg < 3; bg++) R(23 + bg * 4, 22 + by, 2, 5, bg % 2 ? '#d9a441' : '#a8322a'); }
    // neck and head (sitting: neck upright)
    var hb = sit ? -2 : 0, nod = walking ? (frame % 2 ? 1 : 0) : 0;
    R(42, 15 + by + hb, 6, 10, CAM.body); R(45, 9 + by + hb + nod, 6, 9, CAM.body); R(47, 4 + by + hb + nod, 5, 7, CAM.body);
    R(42, 15 + by + hb, 2, 9, CAM.light); R(46, 5 + by + hb + nod, 1.5, 8, CAM.light); R(50, 10 + by + hb + nod, 1.5, 8, CAM.shade);
    var hx = 48, hy = 1 + by + hb + nod;
    R(hx, hy + 1, 8, 6, CAM.body); R(hx + 6, hy + 3, 5, 5, CAM.muzzle); R(hx, hy + 1, 7, 1, CAM.light);
    R(hx + 1, hy - 1, 2, 2.5, CAM.shade);                                  // ear
    R(hx + 4, hy + 2.5, 1.5, 1.5, CAM.eye); R(hx + 4, hy + 2.5, 0.5, 0.5, '#ffffff'); R(hx + 3.5, hy + 1.5, 2.5, 0.5, CAM.dark);
    R(hx + 9.5, hy + 4, 1, 1, CAM.dark);                                      // nostril
    var jaw = chew && Math.sin(t * 7) > 0 ? 0.5 : 0;
    R(hx + 6, hy + 7 + jaw, 5, 1, CAM.shade); R(hx + 7, hy + 6.5, 4, 0.5, '#7a4a3a');
    if (opts.rider) { R(hx + 8, hy + 5, 1, 0.5, '#5a3a1e'); }
  };
  Art.camelPortrait = function (ctx) { portraitFrame(ctx, function (P) {
    P(0, 0, 48, 48, '#f3d9a4');
    P(0, 30, 48, 18, '#e9c47e'); for (var i = 0; i < 12; i++) P(i * 4, 30, 2, 1, '#f6e3b8');
    var c = CAM;
    P(10, 26, 20, 22, c.body); P(10, 26, 4, 22, c.light); P(26, 30, 4, 18, c.shade);
    P(18, 8, 18, 14, c.body); P(30, 14, 12, 12, c.muzzle); P(18, 8, 16, 2, c.light);
    P(20, 4, 4, 6, c.shade); P(21, 5, 2, 4, '#e9a890');
    P(26, 12, 4, 4, '#ffffff'); P(27, 13, 3, 3, c.eye); P(27, 13, 1, 1, '#ffffff'); P(24, 10, 7, 1, c.dark); P(25, 16, 6, 1, c.shade);
    P(38, 18, 2, 2, c.dark); P(31, 24, 11, 2, c.shade); P(33, 23, 8, 1, '#7a4a3a');
    P(10, 34, 20, 6, '#a8322a'); for (var s = 0; s < 10; s++) P(10 + s * 2, 36, 1, 2, s % 2 ? '#f0e6d0' : '#1e1a18');
  }); };

  /* ---------- portraits (48 x 48 grid, scaled to the canvas) ---------- */
  function portraitFrame(ctx, draw) {
    var cv = ctx.canvas, k = cv.width / 48;
    ctx.save(); ctx.setTransform(k, 0, 0, k, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 48, 48);
    draw(function (x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); });
    ctx.restore();
  }
  var BG = Art.PORTRAIT_BG = { player: ['#bfe0e8', '#e9cf96'], saeed: ['#f3d9a4', '#e0b874'], hessa: ['#f8d2dc', '#eab0c0'], rashid: ['#cfe3e2', '#a8cfcc'], khalfan: ['#d6e6c8', '#b8cfa2'], obaid: ['#f0c8a0', '#d89a68'] };
  Art.portrait = function (ctx, who) {
    if (who === 'camel') return Art.camelPortrait(ctx);
    var L = LOOKS[who] || LOOKS.player, bg = BG[who] || BG.player;
    portraitFrame(ctx, function (P) {
      P(0, 0, 48, 48, bg[0]); P(0, 34, 48, 14, bg[1]);
      for (var i = 0; i < 8; i++) P(i * 6 + 1, 44, 4, 2, i % 2 ? '#b8322a' : '#3b2a1e');
      // shoulders and robe
      P(6, 36, 36, 12, L.robe); P(30, 36, 12, 12, L.robeS); P(6, 36, 36, 1, '#ffffff66');
      if (L.bisht) { P(6, 36, 10, 12, L.bisht); P(32, 36, 10, 12, L.bishtS); P(15, 36, 1, 12, L.trim); P(32, 36, 1, 12, L.trim); }
      if (L.vest) { P(8, 37, 9, 11, L.vest); P(31, 37, 9, 11, L.vest); }
      if (L.apron) P(14, 40, 20, 8, L.apron);
      if (L.trim && !L.bisht) P(6, 41, 36, 1, L.trim);
      // neck and face
      P(20, 30, 8, 7, L.skinS);
      P(15, 12, 18, 21, L.skin); P(14, 15, 20, 15, L.skin); P(29, 13, 4, 19, L.skinS); P(15, 30, 18, 3, L.skinS);
      // headwear
      if (L.head === 'turban') {
        P(11, 5, 26, 10, L.cloth); P(11, 8, 26, 2, L.clothS); P(11, 12, 26, 2, L.clothS); P(12, 5, 24, 1, '#5468b8'); P(33, 10, 5, 14, L.cloth);
      } else if (L.head === 'cap') {
        P(13, 6, 22, 8, L.cloth); P(13, 6, 22, 2, '#6a5640'); P(13, 13, 22, 1, L.clothS); P(13, 14, 3, 10, L.beardC); P(32, 14, 3, 10, L.beardC);
      } else {
        P(11, 6, 26, 10, L.cloth); P(9, 12, 6, 26, L.cloth); P(33, 12, 6, 26, L.clothS); P(11, 6, 26, 2, '#ffffff');
        if (L.check) for (var a = 0; a < 13; a++) for (var b = 0; b < 5; b++) if ((a + b) % 2 === 0) P(11 + a * 2, 6 + b * 2, 1, 1, L.check);
        if (L.agal) { P(11, 8, 26, 3, L.agal); P(12, 8, 24, 1, '#5a5550'); }
        if (L.head === 'shayla') { P(9, 12, 6, 30, L.cloth); P(33, 12, 6, 30, L.clothS); P(13, 14, 22, 1, L.clothS); }
      }
      // eyes, brows, nose, mouth
      var ey = 20;
      P(18, ey - 2, 5, 1, '#3a2414'); P(26, ey - 2, 5, 1, '#3a2414');
      P(18, ey, 5, 3, '#ffffff'); P(26, ey, 5, 3, '#ffffff'); P(20, ey, 3, 3, '#3a2414'); P(28, ey, 3, 3, '#3a2414'); P(20, ey, 1, 1, '#ffffff'); P(28, ey, 1, 1, '#ffffff');
      P(24, ey + 2, 2, 5, L.skinS); P(23, ey + 6, 4, 1, L.skinS);
      if (L.beard === 'short') { P(16, 27, 17, 5, L.beardC); P(18, 26, 13, 1, L.beardC); P(21, 28, 7, 1, '#a0564a'); }
      else if (L.beard === 'full') { P(15, 26, 19, 8, L.beardC); P(21, 28, 7, 1, '#a0564a'); }
      else if (L.beard === 'long') { P(15, 26, 19, 9, L.beardC); P(17, 35, 15, 4, L.beardC); P(20, 39, 9, 2, L.beardC); P(21, 28, 7, 1, '#b07060'); }
      else { P(21, 28, 7, 1, '#b0504a'); P(16, 24, 3, 2, '#e89a8a'); P(30, 24, 3, 2, '#e89a8a'); }
      P(15, 12, 1, 18, '#ffffff22');
    });
  };
  Art.portraitCanvas = function (who) {
    var c = document.createElement('canvas');
    c.width = 48; c.height = 48; c.className = 'portrait';
    Art.portrait(c.getContext('2d'), who);
    return c;
  };

  /* ---------- the logo: sun, a palm, and the title in teal and gold ---------- */
  Art.drawLogo = function (canvas) {
    if (!canvas) return;
    var g = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    g.clearRect(0, 0, W, H);
    // sun glow
    var sg = g.createRadialGradient(W * 0.5, H * 0.62, 10, W * 0.5, H * 0.62, H * 0.9);
    sg.addColorStop(0, 'rgba(255,214,120,0.75)'); sg.addColorStop(0.45, 'rgba(255,170,80,0.28)'); sg.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = sg; g.fillRect(0, 0, W, H);
    // a pixel palm on the left and a small one on the right
    function pal(cx, by, s) {
      g.save(); g.translate(cx, by); g.scale(s, s);
      for (var y = 0; y < 26; y++) { g.fillStyle = y % 3 ? '#7a5530' : '#9c7442'; g.fillRect(-2 + y * 0.08, -y * 2, 4, 2); }
      var fr = [[-14, -6], [-12, 2], [-6, 6], [6, 6], [12, 2], [14, -6], [0, -10]];
      fr.forEach(function (d, i) { g.fillStyle = i % 2 ? '#3f7a35' : '#5f9a44'; for (var k = 0; k < 8; k++) g.fillRect(2 + d[0] * k / 7 - 2, -52 + d[1] * k / 7 + k * k * 0.12, 4, 3); });
      g.fillStyle = '#c4702a'; g.fillRect(-2, -48, 4, 5); g.fillRect(3, -47, 3, 4);
      g.restore();
    }
    pal(46, H - 8, 2.2); pal(W - 40, H - 8, 1.6);
    // water line
    g.fillStyle = '#2f78a0'; g.fillRect(70, H - 12, W - 140, 6); g.fillStyle = '#7cc9e0'; for (var i = 0; i < 14; i++) g.fillRect(80 + i * 28, H - 11, 12, 2);
    // the words
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    var size = Math.round(H * 0.56);
    g.font = '900 ' + size + 'px "Trebuchet MS", "Segoe UI", sans-serif';
    var x = W / 2, y = H * 0.72;
    g.lineJoin = 'round';
    g.lineWidth = 12; g.strokeStyle = '#3b2a1e'; g.strokeText('Oasis Days', x + 3, y + 4);
    g.lineWidth = 10; g.strokeStyle = '#3b2a1e'; g.strokeText('Oasis Days', x, y);
    var grad = g.createLinearGradient(0, y - size, 0, y);
    grad.addColorStop(0, '#7fe0d8'); grad.addColorStop(0.5, '#2fa8a2'); grad.addColorStop(0.51, '#24908b'); grad.addColorStop(1, '#1b6f6b');
    var gold = g.createLinearGradient(0, y - size, 0, y);
    gold.addColorStop(0, '#fff0a8'); gold.addColorStop(0.5, '#f2c04a'); gold.addColorStop(0.51, '#e0a636'); gold.addColorStop(1, '#b8741e');
    g.textAlign = 'left';
    var wOasis = g.measureText('Oasis ').width, wAll = g.measureText('Oasis Days').width, left = x - wAll / 2;
    g.fillStyle = grad; g.fillText('Oasis', left, y);
    g.fillStyle = gold; g.fillText('Days', left + wOasis, y);
    // shine
    g.globalAlpha = 0.35; g.fillStyle = '#ffffff'; g.fillRect(left + 6, y - size * 0.68, wAll * 0.55, 3); g.globalAlpha = 1;
    // sparkles
    [[left - 10, y - size * 0.8], [left + wAll + 8, y - size * 0.55]].forEach(function (p) {
      g.fillStyle = '#fff6c0'; g.fillRect(p[0] - 1, p[1] - 6, 2, 12); g.fillRect(p[0] - 6, p[1] - 1, 12, 2);
    });
  };
})(window.OD);
