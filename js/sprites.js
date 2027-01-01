/* Oasis Days — v1.6 "Pixel Craft": the PNG sprite sheets in assets/sprites.
 *   OD.Sprites.load()          loads every sheet listed in js/sprite-data.js. Played from a web
 *                              address (itch.io, a local server) the PNG files are used directly;
 *                              opened straight from the folder (file://) browsers will not let a
 *                              page read PNG pixels, so the same PNGs come from js/sprite-pack.js.
 *   OD.Sprites.draw(...)       draws one frame at whole pixels (nearest-neighbour, never blurred).
 *   OD.Look                    the farmer's look (skin, hair style and colour, shirt, hat):
 *                              palette swaps on the same sprites, saved with each farm.
 * Until the sheets are loaded (a split second) the older drawings in code are used. */
(function (OD) {
  'use strict';
  var D = OD.SPRITE_DATA, Art = OD.Art || (OD.Art = {});     // (the Sprite Lab page loads this file without the game)
  var Sprites = OD.Sprites = { ready: false, failed: false, img: {}, cache: {}, source: null, lastDraw: {}, drawn: 0 };
  var HEX = {}; D.palette.forEach(function (p) { HEX[p.id] = p.hex; });
  Sprites.hex = HEX;

  /* ---------------- loading ---------------- */
  function files() { var f = {}; Object.keys(D.sheets).forEach(function (k) { f[D.sheets[k].file] = true; }); return Object.keys(f); }
  function loadFrom(getSrc, done) {
    var list = files(), left = list.length, bad = 0;
    list.forEach(function (file) {
      var im = new Image();
      im.onload = function () { Sprites.img[file] = im; if (--left === 0) done(bad); };
      im.onerror = function () { bad++; if (--left === 0) done(bad); };
      im.src = getSrc(file);
    });
  }
  function readable() {
    // can the page read the pixels? (needed for the farmer's colour choices)
    try { var c = document.createElement('canvas'); c.width = c.height = 1; var g = c.getContext('2d'); g.drawImage(Sprites.img[files()[0]], 0, 0); g.getImageData(0, 0, 1, 1); return true; }
    catch (e) { return false; }
  }
  function usePack(cb) {
    function go() { Sprites.img = {}; loadFrom(function (f) { return OD.SPRITE_PACK[f]; }, function (bad) { Sprites.source = 'pack'; finish(bad, cb); }); }
    if (OD.SPRITE_PACK) return go();
    var s = document.createElement('script'); s.src = 'js/sprite-pack.js?v=09ca7cc03f';
    s.onload = go; s.onerror = function () { Sprites.failed = true; if (cb) cb(false); };
    document.head.appendChild(s);
  }
  function finish(bad, cb) {
    Sprites.ready = !bad; Sprites.failed = !!bad; Sprites.cache = {};
    if (cb) cb(Sprites.ready);
    if (Sprites.ready && OD.UI && OD.UI.onSpritesReady) OD.UI.onSpritesReady();
  }
  Sprites.load = function (cb) {
    if (location.protocol === 'file:') return usePack(cb);
    loadFrom(function (f) { return f + '?v=09ca7cc03f'; }, function (bad) {
      if (bad || !readable()) return usePack(cb);
      Sprites.source = 'png'; finish(0, cb);
    });
  };

  /* ---------------- colour swaps ---------------- */
  function rgb(hex) { var v = parseInt(hex.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; }
  /* map: { '#rrggbb': '#rrggbb' } */
  Sprites.sheet = function (name, map, mapKey) {
    var S = D.sheets[name]; if (!S || !Sprites.ready) return null;
    var key = name + '|' + (mapKey || '');
    if (Sprites.cache[key]) return Sprites.cache[key];
    var im = Sprites.img[S.file]; if (!im) return null;
    var c = document.createElement('canvas'); c.width = S.w; c.height = S.h;
    var g = c.getContext('2d'); g.drawImage(im, 0, 0);
    if (map && mapKey) {
      var from = {}, n = 0;
      Object.keys(map).forEach(function (h) { if (map[h] !== h) { var a = rgb(h); from[(a[0] << 16) | (a[1] << 8) | a[2]] = rgb(map[h]); n++; } });
      if (n) {
        var data = g.getImageData(0, 0, S.w, S.h), d = data.data;
        for (var i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; var t = from[(d[i] << 16) | (d[i + 1] << 8) | d[i + 2]]; if (t) { d[i] = t[0]; d[i + 1] = t[1]; d[i + 2] = t[2]; } }
        g.putImageData(data, 0, 0);
      }
    }
    Sprites.cache[key] = c;
    return c;
  };
  /* v1.9.9: the sheet at game-pixel size (an HD sheet, d = 2, folded 2 x 2 -> 1; a block keeps its darkest
     pixel so eyes and outlines survive). Used by the self-test to measure sizes like before. */
  Sprites.flat = function (name, map, mapKey) {
    var S = D.sheets[name], src = Sprites.sheet(name, map, mapKey), d = S && S.d || 1;
    if (!src || d === 1) return src;
    var key = 'flat|' + name + '|' + (mapKey || ''); if (Sprites.cache[key]) return Sprites.cache[key];
    var W = src.width / d, H = src.height / d, c = document.createElement('canvas'); c.width = W; c.height = H;
    var a = src.getContext('2d').getImageData(0, 0, src.width, src.height).data, g = c.getContext('2d'), out = g.createImageData(W, H), o = out.data;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var best = -1, lum = 1e9;
      for (var j = 0; j < d; j++) for (var i = 0; i < d; i++) { var q = ((y * d + j) * src.width + x * d + i) * 4; if (a[q + 3] > 40) { var l = a[q] * 3 + a[q + 1] * 6 + a[q + 2]; if (l < lum) { lum = l; best = q; } } }
      if (best >= 0) { var p = (y * W + x) * 4; o[p] = a[best]; o[p + 1] = a[best + 1]; o[p + 2] = a[best + 2]; o[p + 3] = 255; }
    }
    g.putImageData(out, 0, 0);
    return (Sprites.cache[key] = c);
  };
  Sprites.anim = function (name, anim) { var S = D.sheets[name]; return S && S.anims[anim]; };
  /* draw frame f of an animation; x, y = the anchor point (feet) in world pixels */
  Sprites.draw = function (ctx, name, anim, f, x, y, map, mapKey, cell) {
    var S = D.sheets[name], A = S && S.anims[anim], src = Sprites.sheet(name, map, mapKey);
    if (!A || !src) return false;
    var col = cell !== undefined ? cell : ((f % A.frames) + A.frames) % A.frames;
    var keep = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    var ax = S.anchor ? S.anchor[0] : 0, ay = S.anchor ? S.anchor[1] : 0, d = S.d || 1;      // v1.9.9: d = pixel density of the PNG
    ctx.drawImage(src, col * S.fw * d, A.row * S.fh * d, S.fw * d, S.fh * d, Math.round(x) - ax, Math.round(y) - ay, S.fw, S.fh);
    ctx.imageSmoothingEnabled = keep;
    Sprites.lastDraw[name.split('_')[0]] = anim + ':' + col; Sprites.drawn++;
    return true;
  };
  /* the frame of an animation at time t (seconds) */
  Sprites.frameAt = function (name, anim, t) { var A = Sprites.anim(name, anim); return A ? Math.floor(t * A.fps) % A.frames : 0; };
  function shadow(ctx, x, y, rx, ry) { ctx.fillStyle = 'rgba(70,40,20,0.26)'; ctx.beginPath(); ctx.ellipse(Math.round(x) + 0.5, Math.round(y) - 0.5, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }

  /* ---------------- the farmer's look ---------------- */
  var L = D.look, LOOK_KEY = 'oasisDays.look';
  var Look = OD.Look = {};
  Look.blank = function () { return { skin: L.skin.def, hairStyle: L.hairStyle.options[L.hairStyle.def].id, hair: L.hair.options[L.hair.def].id, shirt: L.shirt.options[L.shirt.def].id, hat: true }; };
  Look.clean = function (v) {
    var b = Look.blank(); v = v && typeof v === 'object' ? v : {};
    var ids = function (o) { return o.options.map(function (x) { return x.id; }); };
    return {
      skin: (v.skin | 0) >= 0 && (v.skin | 0) < L.skin.options.length && typeof v.skin === 'number' ? v.skin | 0 : b.skin,
      hairStyle: ids(L.hairStyle).indexOf(v.hairStyle) >= 0 ? v.hairStyle : b.hairStyle,
      hair: ids(L.hair).indexOf(v.hair) >= 0 ? v.hair : b.hair,
      shirt: ids(L.shirt).indexOf(v.shirt) >= 0 ? v.shirt : b.shirt,
      hat: v.hat === undefined ? b.hat : !!v.hat
    };
  };
  /* the default look for new farms (chosen from the title screen; never asked on New game) */
  Look.saved = function () { try { return Look.clean(JSON.parse(localStorage.getItem(LOOK_KEY) || 'null')); } catch (e) { return Look.blank(); } };
  Look.remember = function (v) { try { localStorage.setItem(LOOK_KEY, JSON.stringify(Look.clean(v))); } catch (e) { /* ignore */ } };
  Look.current = function () { var s = OD.Game && OD.Game.state; return s && s.look ? s.look : Look.saved(); };
  Look.sheet = function (v) { return 'farmer_' + v.hairStyle + (v.hat ? '_hat' : ''); };
  Look.key = function (v) { return [v.skin, v.hair, v.shirt].join('.'); };
  Look.map = function (v) {
    var m = {};
    function sw(group, rampTo) { L[group].keys.forEach(function (k, i) { m[HEX[k]] = HEX[rampTo[i] || rampTo[rampTo.length - 1]]; }); }
    sw('skin', L.skin.options[v.skin].ramp);
    sw('hair', L.hair.options.filter(function (o) { return o.id === v.hair; })[0].ramp);
    sw('shirt', L.shirt.options.filter(function (o) { return o.id === v.shirt; })[0].ramp);
    return m;
  };
  /* v5.0: the recoloured farmer sheets are big now (twice the detail): when the look changes, the sheets of the looks before are let go */
  Look.forget = function (v) {
    var keep = '|' + Look.key(v), sheet = Look.sheet(v) + '|';      // kept: this look on this hair and hat sheet, and its portrait
    Object.keys(Sprites.cache).forEach(function (k) { if (/farmer/.test(k) && !/\|$/.test(k) && (k.indexOf(keep) < 0 || (k.indexOf(sheet) < 0 && k.indexOf('portraits_') < 0))) delete Sprites.cache[k]; });
  };
  Look.drawFarmer = function (ctx, v, anim, f, x, y) { return Sprites.draw(ctx, Look.sheet(v), anim, f, x, y, Look.map(v), Look.key(v)); };
  /* v1.7.2: the player gets a dark 1-pixel outline around the whole figure so he stands out on sand
     (built once per look from the recoloured sheet; frames are separate cells, so nothing bleeds) */
  var OUTLINE = [46, 26, 28];
  Sprites.outlined = function (name, map, mapKey) {
    var key = 'ol|' + name + '|' + (mapKey || '');
    if (Sprites.cache[key]) return Sprites.cache[key];
    var S = D.sheets[name], src = Sprites.sheet(name, map, mapKey);
    if (!S || !src) return null;
    var c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    var g = c.getContext('2d'); g.drawImage(src, 0, 0);
    var img; try { img = g.getImageData(0, 0, c.width, c.height); } catch (e) { return src; }
    var d = img.data, W = c.width, H = c.height, out = new Uint8ClampedArray(d);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var i = (y * W + x) * 4; if (d[i + 3]) continue;
      var FW = S.fw * (S.d || 1), FH = S.fh * (S.d || 1), cx0 = x - x % FW, cy0 = y - y % FH, hit = false, R = S.d || 1;
      for (var k = 0; k < 4 * R && !hit; k++) {          // v1.9.9: on an HD sheet the outline is 2 pixels wide (still 1 game pixel)
        var st = 1 + Math.floor(k / 4), nx = x + [1, -1, 0, 0][k % 4] * st, ny = y + [0, 0, 1, -1][k % 4] * st;
        if (nx < cx0 || ny < cy0 || nx >= cx0 + FW || ny >= cy0 + FH) continue;
        if (d[(ny * W + nx) * 4 + 3] > 128) hit = true;
      }
      if (hit) { out[i] = OUTLINE[0]; out[i + 1] = OUTLINE[1]; out[i + 2] = OUTLINE[2]; out[i + 3] = 255; }
    }
    img.data.set(out); g.putImageData(img, 0, 0);
    Sprites.cache[key] = c; return c;
  };
  Look.drawPlayer = function (ctx, v, anim, f, x, y) {
    var name = Look.sheet(v), S = D.sheets[name], A = S && S.anims[anim], src = A && Sprites.outlined(name, Look.map(v), Look.key(v));
    if (!src) return Look.drawFarmer(ctx, v, anim, f, x, y);
    var col = ((f % A.frames) + A.frames) % A.frames, keep = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    var d = S.d || 1;
    ctx.drawImage(src, col * S.fw * d, A.row * S.fh * d, S.fw * d, S.fh * d, Math.round(x) - S.anchor[0], Math.round(y) - S.anchor[1], S.fw, S.fh);
    ctx.imageSmoothingEnabled = keep; Sprites.lastDraw.farmer = anim + ':' + col; Sprites.drawn++;
    return true;
  };

  /* ---------------- the game's drawings, now from the sheets ---------------- */
  var old = { human: Art.human, player: Art.player, rider: Art.rider, camel: Art.camel, crop: Art.crop, portrait: Art.portrait, camelPortrait: Art.camelPortrait };
  Sprites.old = old;
  function now() { return OD.Game ? OD.Game.time : 0; }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h % 97) / 97; }

  /* the farmer: idle, walk, carry, tools, sleep */
  Art.player = function (ctx, x, y, facing, walkFrame, held, actT) {
    if (!Sprites.ready) return old.player.apply(Art, arguments);
    var G = OD.Game, p = G && G.player, s = G && G.state, v = Look.current(), t = now(), anim, f;
    var dir = facing || 'down', item = s ? OD.HOTBAR[s.selected] : null;
    // v1.8: frame counts and speeds come from the sheet (48 x 48 hero: walk 8, idle 6, tools 5...)
    var sheet = D.sheets[Look.sheet(v)], A = function (n) { return sheet.anims[n] || { frames: 1, fps: 1 }; };
    if (p && p.sleeping) { anim = 'sleep'; f = Math.floor(t * 1.5) % 2; }
    else if (actT > 0) {
      anim = held === 'hoe' ? 'hoe' : (held === 'can' ? 'water' : (item && item.kind === 'seed' ? 'plant' : 'harvest'));
      anim += '_' + dir; f = Math.min(A(anim).frames - 1, Math.floor((1 - actT) * A(anim).frames));
    } else if (walkFrame >= 0) {
      var carry = s && OD.Inv && OD.Inv.total(s.bag) >= Math.ceil(OD.CONFIG.bagCapacity / 2);
      anim = (carry ? 'carry_' : 'walk_') + dir; f = Math.floor(((p && p.walkT) || 0) * A(anim).fps) % A(anim).frames;
      if (p) p.idleSince = t;
    } else if (p && p.happyUntil > t && sheet.anims['happy_' + dir]) {
      anim = 'happy_' + dir; f = Math.max(0, Math.min(3, Math.floor((1 - (p.happyUntil - t) / 0.5) * 4)));         // a small jump of joy
    } else if (s && s.energy < OD.Game.energyMax() * 0.2 && sheet.anims['tired_' + dir]) {
      anim = 'tired_' + dir; f = Math.floor(t * A(anim).fps) % A(anim).frames;                         // low energy: he slumps
    } else {
      var idleFor = p ? t - (p.idleSince === undefined ? (p.idleSince = t) : p.idleSince) : 0;
      if (idleFor > 6 && (idleFor % 9) < 0.8 && sheet.anims['wipe_' + dir]) { anim = 'wipe_' + dir; f = Math.min(3, Math.floor((idleFor % 9) / 0.2)); }   // now and then he wipes his forehead
      else { anim = 'idle_' + dir; f = Math.floor(t * A(anim).fps) % A(anim).frames; }
    }
    if (anim !== 'sleep') { ctx.fillStyle = 'rgba(60,34,18,0.36)'; ctx.beginPath(); ctx.ellipse(Math.round(x) + 0.5, Math.round(y) - 0.5, 6.5, 2, 0, 0, Math.PI * 2); ctx.fill(); }   // v1.7.2: a clearer shadow under the player
    Look.drawPlayer(ctx, v, anim, f, x, y);
  };
  /* the farmer sitting on Mezyona (drawn after her; see Art.camel for the order in the front view) */
  Art.rider = function (ctx, x, y, facing) {
    if (!Sprites.ready) return old.rider.apply(Art, arguments);
    var p = OD.Game && OD.Game.player, dir = facing || 'right', C = D.sheets.camel, seat = C.seat[dir] || C.seat.right;
    var R = D.sheets[Look.sheet(Look.current())], f = p && p.moving ? Math.floor(now() * 4) % 2 : 0;
    var sx = Math.round(x) - C.anchor[0] + seat[0], sy = Math.round(y) - C.anchor[1] + seat[1];
    Look.drawFarmer(ctx, Look.current(), 'ride_' + dir, f, sx - R.seat[0] + R.anchor[0], sy - R.seat[1] + R.anchor[1]);
  };
  /* villagers (and the player through the old code path) */
  Art.human = function (ctx, x, y, who, facing, frame, pose, t, actT) {
    var name = 'villager_' + who;
    if (!Sprites.ready || !D.sheets[name]) {
      var a = Array.prototype.slice.call(arguments); if (a[5] > 3) a[5] = a[5] % 4;
      return old.human.apply(Art, a);
    }
    t = t === undefined ? now() : t;
    var dir = facing || 'down', anim, f;
    if (pose === 'sit') { anim = 'sit_down'; f = Math.floor(t * 1.5 + hash(who) * 2) % 2; }
    else if (pose === 'hoe' || pose === 'water' || pose === 'reach') { anim = pose + '_' + dir; f = Math.floor((actT || 0) * 4) % 4; }
    else if (frame >= 0) { anim = 'walk_' + dir; f = frame % 6; }
    else if (Sprites.talking(who)) { anim = 'talk_down'; f = Math.floor(t * 6) % 4; }
    else { anim = 'idle_' + dir; f = Math.floor(t * 4 + hash(who) * 4) % 4; }
    if (pose !== 'sit') shadow(ctx, x, y, 5, 1.5);
    Sprites.draw(ctx, name, anim, f, x, y);
  };
  Sprites.talking = function (who) {
    var UI = OD.UI, W = OD.World, tm = now();
    if (UI && (UI.modal === 'person' && UI.personWho === who)) return true;
    return !!(W && W.bubbles && W.bubbles.some(function (b) { return b.anchor && b.anchor.id === who && b.until > tm; }));
  };
  /* Mezyona */
  var BL = D.blanket;
  function blanketName(hex) {
    if (!hex) return 'red';
    var a = rgb(hex), best = 'red', bd = 1e9;
    Object.keys(BL.options).forEach(function (k) { var b = rgb(HEX[BL.options[k][2]]), d = Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2) + Math.pow(a[2] - b[2], 2); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  Sprites.blanketMap = function (hex) {
    var n = blanketName(hex), m = {};
    BL.keys.forEach(function (k, i) { m[HEX[k]] = HEX[BL.options[n][i]]; });
    return { map: m, key: n };
  };
  Art.camel = function (ctx, x, y, facing, frame, opts) {
    if (!Sprites.ready) return old.camel.apply(Art, arguments);
    opts = opts || {};
    var t = opts.t !== undefined ? opts.t : now(), dir = facing || 'right', sideDir = dir === 'left' || dir === 'right' ? dir : 'left';
    var idle = opts.idle || 0, anim, f, bags = opts.bags ? 'bags_' : '', T = OD.Camel || {};
    if (opts.rider) { anim = 'ridden_' + dir; f = opts.moving ? Math.floor(t * 9) % 6 : 0; }
    else if (opts.sit) { anim = 'sit_' + sideDir; f = Math.floor(t * 2) % 2; }
    else if (T.eatUntil > t && !opts.moving) { anim = 'eat_' + sideDir; f = Math.floor(t * 4) % 4; }
    else if (T.hopUntil > t && !opts.moving) { anim = 'hop_' + sideDir; f = Math.min(3, Math.floor((1 - (T.hopUntil - t) / 0.6) * 4)); }
    // v1.8.1: her own day (camel.js): sitting, sitting down, standing up, eating / drinking
    else if (opts.act === 'sit') { anim = 'sit_' + sideDir; f = Math.floor(t * 2) % 2; }
    else if (opts.act === 'sitdown' || opts.act === 'standup') { anim = opts.act + '_' + sideDir; f = Math.max(0, Math.min(3, Math.floor((opts.actK || 0) * 4))); }
    else if (opts.act === 'eat') { anim = 'eat_' + sideDir; f = Math.floor(t * 4) % 4; }
    else if (opts.standT > 0) { anim = 'standup_' + sideDir; f = Math.min(3, Math.floor((1 - opts.standT / 0.6) * 4)); }
    else if (opts.moving) { anim = bags + 'walk_' + dir; f = Math.floor(t * 9) % 6; }
    else if (idle > 6.6) { anim = 'sit_' + sideDir; f = Math.floor(t * 2) % 2; }
    else if (idle > 6) { anim = 'sitdown_' + sideDir; f = Math.min(3, Math.floor((idle - 6) / 0.15)); }
    else { anim = bags + 'idle_' + dir; f = Math.floor(t * 3) % 4; }
    var bm = Sprites.blanketMap(opts.blanket);
    shadow(ctx, x, y, 11, 2.2);                                    // v1.9.5: she is 2 x 2 tiles
    // front view with a rider: the farmer sits behind the neck, so draw the rider first
    if (opts.rider && dir === 'down' && opts.riderFirst) opts.riderFirst();
    Sprites.draw(ctx, 'camel', anim, f, x, y, bm.map, bm.key);
  };
  /* crops and fruit trees (with a 1-pixel sway of the leaves in the wind) */
  var CROPS = D.sheets.crops, TREES = D.sheets.trees;
  Art.crop = function (ctx, type, stage, x, y, time) {
    if (!Sprites.ready) return old.crop.apply(Art, arguments);
    var tree = OD.CROPS[type] && OD.CROPS[type].tree;
    if (tree && stage >= 2 && TREES.order.indexOf(type) >= 0) {
      var sid = OD.Season ? OD.Render.season() : 'winter';
      var mode = stage >= 3 ? 'fruit' : (type === 'dates' && sid === 'spring' ? 'flower' : 'grown');
      return Sprites.draw(ctx, 'trees', type, 0, x, y, null, null, TREES.cols.indexOf(mode));
    }
    var row = CROPS.order.indexOf(type); if (row < 0) return old.crop.apply(Art, arguments);
    var src = Sprites.sheet('crops'); if (!src) return;
    var wl = OD.Weather && OD.Weather.wind ? OD.Weather.wind() : 0;
    var sway = stage > 0 && Math.sin((time || 0) * (1.4 + wl * 1.6) + x * 0.3 + y * 0.2) > (0.6 - wl * 0.35) ? 1 : 0;
    var sx = Math.min(3, stage) * 16, sy = row * 16, X = Math.round(x), Y = Math.round(y);
    var keep = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, sx, sy, 16, 9, X + sway, Y, 16, 9);           // the leaves sway, the stem stays
    ctx.drawImage(src, sx, sy + 9, 16, 7, X, Y + 9, 16, 7);
    ctx.imageSmoothingEnabled = keep;
  };
  /* portraits (64 x 64) */
  Art.portrait = function (ctx, who) {
    if (!Sprites.ready) return old.portrait.apply(Art, arguments);
    var cv = ctx.canvas;
    if (cv.width < 64) { cv.width = 64; cv.height = 64; }
    var k = Math.max(1, Math.floor(cv.width / 64));
    ctx.save(); ctx.setTransform(k, 0, 0, k, 0, 0); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, 64, 64);
    var ok;
    if (who === 'player') { var v = Look.current(), P = D.sheets.portraits_farmer; ok = Sprites.draw(ctx, 'portraits_farmer', 'faces', 0, 0, 0, Look.map(v), Look.key(v), P.order.indexOf(v.hairStyle + (v.hat ? '_hat' : ''))); }
    else {
      var i = D.sheets.portraits.order.indexOf(who);
      ok = i >= 0 && Sprites.draw(ctx, 'portraits', 'faces', 0, 0, 0, null, null, i);
    }
    ctx.restore();
    if (!ok) { cv.width = 48; cv.height = 48; old.portrait.call(Art, cv.getContext('2d'), who); }
  };
  Art.camelPortrait = function (ctx) { if (!Sprites.ready) return old.camelPortrait.apply(Art, arguments); Art.portrait(ctx, 'camel'); };
  Art.portraitCanvas = function (who) {
    var c = document.createElement('canvas'); c.width = 64; c.height = 64; c.className = 'portrait';
    Art.portrait(c.getContext('2d'), who); return c;
  };
})(window.OD);
