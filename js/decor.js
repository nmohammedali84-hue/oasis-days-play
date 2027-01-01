/* Oasis Days — v5.5 "Make It Yours" (things and prices: data-decor.js; pictures: art-decor.js).
 *   DECORATE  Menu > Decorate my farm: choose a thing, walk on the farm, Use puts it on the tile you face (pays its
 *             price), Take back gives the whole price back. A thing never closes a way: every tile you could reach stays
 *             reachable, and doors, posts, troughs and gates keep a free tile around them.
 *   CLOTHES   new shirt colours for the farmer (then in the look window) and blankets for the camel (only looks).
 *   PHOTO     a picture of the whole farm in a frame (menu > Farm photo); Save picture puts it on this device. Share opens the
 *             device's own share window where it has one, behind the grown-ups check; the game itself sends nothing.
 *   SAVE      s.decor = { put: { "x,y": id }, shirts: {}, blankets: {}, blanket: '' }; older farms start empty (SAVE_VERSION stays 7). */
(function (OD) {
  'use strict';
  var TS = OD.TILE, D = OD.DECOR, C = OD.Decor = { mode: '' }, A = OD.ArtDecor, UI = OD.UI, farm = OD.Areas.farm, T = OD.MapT;
  function G() { return OD.Game; }
  function S() { return G() && G().state; }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function say(t, cls) { UI.toast('plain', { t: t }, cls); }
  function save() { if (OD.Save) OD.Save.request('decor'); }
  function xy(k) { var q = k.split(','); return { x: +q[0], y: +q[1] }; }
  function open(x, y) { var t = farm.inside(x, y) ? farm.tiles[y * farm.w + x] : -1; return t === T.SAND || t === T.GRASS; }

  C.fresh = function () { return { put: {}, shirts: {}, blankets: {}, blanket: '' }; };
  C.read = function (d) {
    var r = C.fresh(), n = 0; if (!d || typeof d !== 'object') return r;
    if (d.put && typeof d.put === 'object') Object.keys(d.put).forEach(function (k) {
      if (n >= D.max || !/^\d{1,2},\d{1,2}$/.test(k) || typeof d.put[k] !== 'string' || !has(D.items, d.put[k])) return;
      var q = xy(k); if (!open(q.x, q.y) || kept(q.x, q.y, d.put[k])) return; r.put[q.x + ',' + q.y] = d.put[k]; n++;
    });
    D.shirts.forEach(function (q) { if (d.shirts && d.shirts[q.id] === true) r.shirts[q.id] = true; });
    D.blankets.forEach(function (q) { if (d.blankets && d.blankets[q.id] === true) r.blankets[q.id] = true; });
    if (typeof d.blanket === 'string' && has(r.blankets, d.blanket)) r.blanket = d.blanket;
    return r;
  };
  C.get = function (s) { s = s || S(); if (!s.decor) s.decor = C.fresh(); return s.decor; };
  C.at = function (x, y) { var s = S(), p = s && s.decor && s.decor.put, k = x + ',' + y; return p && has(p, k) ? p[k] : null; };
  function solidItem(id) { return !D.items[id].flat && !D.items[id].open; }

  /* you walk around the solid ones; no ditch and no scarecrow on any of them */
  var solid0 = farm.solid, ditch0 = farm.ditchable, scare0 = OD.Fauna.canPlace;
  farm.solid = function (x, y) { var id = C.at(x, y); return !!(id && solidItem(id)) || solid0(x, y); };
  farm.ditchable = function (x, y) { return !C.at(x, y) && ditch0(x, y); };
  OD.Fauna.canPlace = function (x, y) { return !C.at(x, y) && scare0.apply(this, arguments) && !C.closes(x, y); };      // a scarecrow does not close a way either

  /* ---------- where a thing may stand ---------- */
  var PLAIN = {}; [T.SAND, T.GRASS, T.FIELD, T.FENCE, T.PALM, T.ROCK, T.DUNE, T.SHRUB, T.WATER, T.DRY, T.PEN].forEach(function (t) { PLAIN[t] = true; });
  /* tiles that always stay free for solid things: next to doors, posts, troughs, gates, bridges and the way out; where the children play, the fire seats, the camel's places */
  function kept(x, y, id) {
    var sp = farm.spawn, ch = farm.camelHome, m = farm.manureSpot, P = OD.FAMILY.play, F = OD.FAUNA;
    if (x === sp.x && y === sp.y || x === m.x && y === m.y || Math.abs(ch.x - x) <= 1 && Math.abs(ch.y - y) <= 1) return true;
    if (!solidItem(id)) return false;
    if (OD.TREASURE2.finds.some(function (f) { return f.spot.area === 'farm' && f.spot.x === x && f.spot.y === y; })) return true;           // the old treasure must stay diggable
    if (Math.abs(sp.x - x) + Math.abs(sp.y - y) <= 1 || x >= P.x0 && x <= P.x1 && y >= P.y0 && y <= P.y1) return true;
    if (farm.fireSeats.some(function (q) { return q.x === x && q.y === y; })) return true;
    if (F.flock && F.flock.gateRoute && F.flock.gateRoute.some(function (q) { return Math.abs(q[0] - x) <= 1 && q[1] === y; })) return true;
    if (F.camel && F.camel.shade && F.camel.shade.spot[0] === x && F.camel.shade.spot[1] === y) return true;
    if (OD.FALCON2 && OD.FALCON2.perchSpot.area === 'farm' && Math.abs(OD.FALCON2.perchSpot.x - x) + Math.abs(OD.FALCON2.perchSpot.y - y) <= 1) return true;
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (d) { var i = (y + d[1]) * farm.w + x + d[0]; return !PLAIN[farm.tiles[i]]; });
  }
  /* how many tiles the farmer can reach from the tent door (skip = one more closed tile); the pen gates count as open, the farmer can open them */
  C.reach = function (skip) {
    var W = farm.w, seen = new Uint8Array(W * farm.h), sp = farm.spawn, todo = [sp.y * W + sp.x], n = 0; seen[todo[0]] = 1;
    while (todo.length) {
      var i = todo.pop(), x = i % W, y = (i - x) / W; n++;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var a = x + d[0], b = y + d[1], j = b * W + a; if (a < 0 || b < 0 || a >= W || b >= farm.h || seen[j] || j === skip || farm.solid(a, b) && farm.tiles[j] !== T.GATE) return; seen[j] = 1; todo.push(j); });
    }
    return n;
  };
  /* would something solid here close a way? (the answer is kept until something on the farm changes: the hint asks on every frame) */
  var ver = 0, kept1 = { k: '', t: {} };
  C.closes = function (x, y) {
    var s = S(), k = ver + '|' + s.day + '|' + JSON.stringify(OD.Fauna.scarecrows(s)), i = y * farm.w + x; if (kept1.k !== k) kept1 = { k: k, all: C.reach(), t: {} };
    if (kept1.t[i] === undefined) kept1.t[i] = C.reach(i) < kept1.all - 1; return kept1.t[i];
  };
  /* v5.7: a gift is yours once: there is one, and only after Wren gave it */
  C.gift = function (s, id) { var p = C.get(s).put; return !!(OD.Mapper && OD.Mapper.get(s).done) && !Object.keys(p).some(function (k) { return p[k] === id; }); };
  /* why it cannot stand here ('' = it can) */
  C.why = function (id, x, y) {
    var s = S(), k = x + ',' + y, P = G().player, c = s.camel;
    if (s.area !== 'farm') return 'Only on your farm.';
    if (Object.keys(C.get(s).put).length >= D.max) return 'Your farm is full of lovely things already. Take one back first.';
    if (s.coins < D.items[id].price) return 'You need ' + D.items[id].price + ' coins for this.';
    if (C.at(x, y)) return 'Something stands here already.';
    if (D.items[id].gift && !C.gift(s, id)) return 'You have put it down already.';
    if (!open(x, y) || farm.solid(x, y) || s.ditches[k] || s.debris[k]) return 'Put it on free sand or grass, not on the field.';
    if (G().pickupAt(x, y) || OD.World.goatAt(s, 'farm', x, y)) return 'Something lies here. Pick it up first.';
    if (kept(x, y, id)) return 'This place must stay free.';
    if (solidItem(id)) {
      var px = x * TS, py = y * TS, over = function (o, b) { return o.x + b.hw > px && o.x - b.hw < px + TS && o.y + b.bottom > py && o.y - b.top < py + TS; };
      if (over(P, P.box)) return 'You are standing here. Step back a little.';
      if (c.area === 'farm' && !c.riding && over(c, { hw: 8, top: 4, bottom: 1 })) return c.name + ' is standing here.';
      if (OD.Fauna.flock(s).concat(OD.Ranch.list(s).map(function (a) { return OD.Ranch.pos[a.id]; })).some(function (a) { return a && over(a, { hw: 6, top: 5, bottom: 1 }); })) return 'An animal is standing here. Wait a moment.';
      if (C.closes(x, y)) return 'This would close the way. Leave an opening, or use a garden gate.';
    }
    return '';
  };
  C.put = function (id, x, y) {
    var s = S(), why = C.why(id, x, y); if (why) { say(why, 'warn'); return false; }
    ver++; if (solidItem(id) && C.closes(x, y)) { say('This would close the way.', 'warn'); return false; } s.coins -= D.items[id].price; C.get(s).put[x + ',' + y] = id; ver++; G().stat('decorPut');
    G().player.actT = 1; OD.Audio.play('store'); G().burst({ x: x, y: y }, ['#fff6c0', '#ecd29a'], 8, -1); save(); return true;
  };
  C.take = function (x, y) {
    var s = S(), id = C.at(x, y); if (!id) { say('Nothing to take back here.'); return false; }
    delete C.get(s).put[x + ',' + y]; ver++; s.coins += D.items[id].price; G().player.actT = 1; OD.Audio.play('pickup'); say(D.items[id].name + ' taken back' + (D.items[id].gift ? '.' : ': +' + D.items[id].price + ' coins.'), 'good'); save(); return true;
  };

  /* ---------- decorating: Use puts or takes ---------- */
  var bar = null;
  C.start = function (id) {
    var s = S(); if (s.area !== 'farm') { say('Go to your farm first.', 'warn'); return false; }
    if (s.camel.riding) G().dismount(true);
    if (s.camel.riding) { say('Climb down first.', 'warn'); return false; }
    C.mode = id; UI.close(); showBar(); return true;
  };
  C.stop = function () { C.mode = ''; if (bar) bar.classList.remove('show'); document.body.classList.remove('decorating'); };
  function showBar() {
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'decor-bar'; bar.innerHTML = '<canvas width="64" height="80"></canvas><span></span><button type="button" class="btn">Other things</button><button type="button" class="btn primary">Done</button>';
      var b = bar.querySelectorAll('button'); b[0].addEventListener('click', function () { b[0].blur(); C.stop(); C.open(); }); b[1].addEventListener('click', function () { b[1].blur(); C.stop(); });
      document.getElementById('hint').parentNode.appendChild(bar);
    }
    var it = D.items[C.mode], g = bar.querySelector('canvas').getContext('2d'); icon(g, C.mode, 64, 80);
    bar.querySelector('canvas').style.display = it ? '' : 'none';
    bar.querySelector('span').innerHTML = it ? '<b>' + it.name + '</b><br>' + (it.gift ? 'A gift' : it.price + ' of your ' + S().coins + (S().coins === 1 ? ' coin' : ' coins')) : '<b>Take back</b><br>Face a thing';
    bar.classList.add('show'); document.body.classList.add('decorating');
  }
  var ctx0 = G().contextAction, use0 = G().useAction, last = { k: '', r: false };
  function ok(tg) { var s = S(), k = [C.mode, tg.x, tg.y, s.coins, Object.keys(C.get(s).put).length, Math.round(G().player.x), Math.round(G().player.y)].join(); if (last.k !== k) last = { k: k, r: !C.why(C.mode, tg.x, tg.y) }; return last.r; }
  function on() { return C.mode && S() && S().area === 'farm' && G().player; }
  G().contextAction = function () { if (!on()) return ctx0.apply(this, arguments); var tg = G().player.target(); return C.mode === 'take' ? (C.at(tg.x, tg.y) ? 'hintTakeBack' : null) : ok(tg) ? 'hintPutHere' : 'hintNoPut'; };
  G().useAction = function () {
    if (!on()) return use0.apply(this, arguments);
    var tg = G().player.target(), r = C.mode === 'take' ? C.take(tg.x, tg.y) : C.put(C.mode, tg.x, tg.y); showBar(); return r ? 'decor' : 'none';
  };
  var update0 = G().update;
  G().update = function () { var r = update0.apply(this, arguments); if (C.mode && (!on() || G().mode !== 'play' || UI.isOpen())) C.stop(); return r; };

  /* ---------- windows ---------- */
  function E(x) { return OD.esc(String(x)); }
  function near(put, k) { var q = xy(k); return function (dx, dy) { var o = put[(q.x + dx) + ',' + (q.y + dy)]; return o === 'fence' || o === 'gate'; }; }
  function none() { return false; }
  function icon(g, id, w, h) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); if (!has(D.items, id)) return; var z = w / 32 * (D.items[id].tall ? 1.12 : 1.55); g.setTransform(z, 0, 0, z, w / 2 - 8 * z, h - 17 * z); A[id](g, 0, 0, 0, none); }
  C.open = function (tab) {
    C.tab = tab = tab || C.tab || 'things'; var s = S(), c = C.get(s), away = s.area !== 'farm', html;
    function t(id, name) { return '<button type="button" class="tab' + (tab === id ? ' on' : '') + '" data-ui="decor" data-arg="tab:' + id + '">' + name + '</button>'; }
    html = '<div class="shop-head"><h2>Make it yours</h2><div class="purse">' + UI.icon('coin') + '<b>' + s.coins + '</b></div></div><div class="tabs">' + t('things', 'Garden things') + t('clothes', 'Clothes') + '</div>';
    if (tab === 'things') {
      html += '<p class="sub small">' + E(away ? 'Go to your farm to decorate it.' : 'Choose a thing and put it where you like. Taking it back gives all your coins back.') + '</p><div class="ach-body"><div class="decor-list">' + D.order.filter(function (id) { return !D.items[id].gift || C.gift(s, id); }).map(function (id) {
        var it = D.items[id]; return '<button type="button" class="decor-item" data-ui="decor" data-arg="put:' + id + '"' + (away || s.coins < it.price ? ' disabled' : '') + '><canvas width="64" height="80" data-decor="' + id + '"></canvas><b>' + E(it.name) + '</b><span>' + (it.gift ? 'A gift' : it.price + ' coins') + '</span></button>';
      }).join('') + '</div></div>';
    } else {
      html += '<div class="ach-body"><h3>Shirts</h3>' + D.shirts.map(function (q) { var own = c.shirts[q.id], wear = OD.Look.current().shirt === q.id; return row(q.ramp[2], q, own, wear, 'shirt'); }).join('') +
        '<h3>Blankets for ' + E(s.camel.name) + '</h3>' + (c.blanket ? '<div class="shop-row"><span class="decor-swatch" style="background:' + (s.camel.saddle === 'gold' ? '#d9a441' : '#a8322a') + '"></span><div class="name">Her own blanket</div>' + UI.btn('decor', '', '', 'blanket:', false, null, 'Use') + '</div>' : '') +
        D.blankets.map(function (q) { return row(q.hex, q, c.blankets[q.id], c.blanket === q.id, 'blanket'); }).join('') + '</div>';
    }
    function row(hex, q, own, wear, kind) { return '<div class="shop-row"><span class="decor-swatch" style="background:' + OD.Sprites.hex[hex] + '"></span><div class="name">' + E(q.name) + '<span class="small">' + (wear ? 'In use now' : own ? 'Yours' : '') + '</span></div>' + (own ? '' : UI.priceTag(q.price)) + UI.btn('decor', '', own ? '' : 'primary', kind + ':' + q.id, wear || !own && s.coins < q.price, null, own ? (kind === 'shirt' ? 'Wear' : 'Use') : 'Buy') + '</div>'; }
    UI.open('decor', html + '<div class="row">' + (tab === 'things' ? UI.btn('decor', '', '', 'take', away || !Object.keys(c.put).length, null, 'Take back') : '') + UI.btn('decor', '', '', 'photo', false, null, 'Farm photo') + UI.btn('decor', '', '', 'menu', false, null, 'Back') + UI.btn('close', 'close', 'primary') + '</div>');
    document.querySelectorAll('#modal-box canvas[data-decor]').forEach(function (cv) { icon(cv.getContext('2d'), cv.getAttribute('data-decor'), 64, 80); });
  };
  C.buyShirt = function (id) {
    var s = S(), c = C.get(s), q = D.shirts.filter(function (o) { return o.id === id; })[0]; if (!q) return false;
    if (!c.shirts[id]) { if (s.coins < q.price) return false; s.coins -= q.price; c.shirts[id] = true; OD.Audio.play('coinBuy'); }
    UI.lookFrom = 'settings'; UI.setLook('shirt', id); save(); return true;
  };
  C.buyBlanket = function (id) {
    var s = S(), c = C.get(s), q = D.blankets.filter(function (o) { return o.id === id; })[0]; if (id === '') { c.blanket = ''; save(); return true; } if (!q) return false;
    if (!c.blankets[id]) { if (s.coins < q.price) return false; s.coins -= q.price; c.blankets[id] = true; OD.Audio.play('coinBuy'); }
    c.blanket = id; save(); return true;
  };
  var blanket0 = OD.Camel.blanket;
  OD.Camel.blanket = function (c) { var s = S(), b = s && c === s.camel && s.decor && s.decor.blanket, q = b && D.blankets.filter(function (o) { return o.id === b; })[0]; return q ? OD.Sprites.hex[q.hex] : blanket0.apply(this, arguments); };
  /* the look window shows a bought shirt only when it is yours */
  C.shirtOpen = function (id) { var s = S(); return !D.shirts.some(function (q) { return q.id === id; }) || !!(s && G().mode !== 'title' && C.get(s).shirts[id]); };

  /* ---------- the farm photo ---------- */
  C.photo = function () {
    var s = S(), pic = OD.Render.photo(farm), B = 28, F = 84, c = document.createElement('canvas'), g; c.width = pic.width + B * 2; c.height = pic.height + B + F; g = c.getContext('2d');
    g.fillStyle = '#fff8e8'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#e0a820'; g.fillRect(B - 6, B - 6, pic.width + 12, pic.height + 12); g.drawImage(pic, B, B);
    g.fillStyle = '#3b2418'; g.textBaseline = 'middle'; g.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif'; g.fillText('My oasis farm', B, c.height - F / 2);
    g.textAlign = 'right'; g.font = '24px "Trebuchet MS", Verdana, sans-serif'; g.fillText('Day ' + s.day + ' · Oasis Days', c.width - B, c.height - F / 2);
    return c;
  };
  /* can this device hand a picture to another app? (most phones can) */
  C.canShare = function () { try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.png', { type: 'image/png' })] })); } catch (e) { return false; } };
  C.openPhoto = function (fromMenu) { C.sharing = false;
    C.photoBack = fromMenu ? 'menu' : 'back';
    var c = C.photo(); C.file = null;
    if (c.toBlob && C.canShare()) c.toBlob(function (b) { if (b && C.last === c) C.file = new File([b], C.photoName(), { type: 'image/png' }); }, 'image/png');      // made now: a share must start inside the tap
    G().stat('farmPhotos'); OD.Audio.play('click'); C.last = c; c.id = 'decor-photo'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'A picture of your farm');
    UI.open('photo', '<h2>Your farm photo</h2><div class="decor-pic"></div><p class="sub small">' + (C.canShare() ? 'Share it with your friends, or keep it on this device.' : 'Save picture keeps it on this device. Then you can show it to your friends.') + '</p><div class="row">' + (C.canShare() ? UI.btn('decor', '', 'primary', 'sharephoto', false, null, 'Share') : '') + UI.btn('decor', '', C.canShare() ? '' : 'primary', 'savephoto', false, null, 'Save picture') + UI.btn('decor', '', '', C.photoBack, false, null, 'Back') + '</div>');
    document.querySelector('#modal-box .decor-pic').appendChild(c);
  };
  C.photoName = function () { return 'my-oasis-farm-day-' + S().day + '.png'; };
  /* the device's own window asks who gets it; the game never knows */
  C.sharePhoto = function () {
    if (!C.file) { say('The picture is not ready yet. Try again.', 'warn'); return false; }
    var d = { files: [C.file], title: 'My oasis farm', text: 'My farm in Oasis Days' + (location.protocol === 'https:' ? ': ' + location.origin + location.pathname : '') };
    if (C.sharing) return false;      // the share window is open already
    C.sharing = true; navigator.share(d).then(function () { C.sharing = false; }, function (e) { C.sharing = false; if (!e || e.name !== 'AbortError') say('Sharing did not work. Use Save picture.', 'warn'); });
    return true;
  };
  C.savePhoto = function () {
    if (!C.last || !C.last.toBlob) return false;
    C.last.toBlob(function (blob) {
      if (!blob) { say('The picture could not be saved.', 'warn'); return; }
      var url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = C.photoName(); a.style.display = 'none'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
    }, 'image/png');
    return true;
  };

  var extra0 = UI.onModalClickExtra;
  UI.onModalClickExtra = function (a, arg) {
    if (a !== 'decor') return extra0 ? extra0(a, arg) : false;
    var p = String(arg || '').split(':');
    if (p[0] === 'put' && has(D.items, p[1])) C.start(p[1]);
    else if (p[0] === 'take') C.start('take');
    else if (p[0] === 'tab') { OD.Audio.play('click'); C.open(p[1] === 'clothes' ? 'clothes' : 'things'); }
    else if (p[0] === 'shirt') { C.buyShirt(p[1]); C.open(); }
    else if (p[0] === 'blanket') { C.buyBlanket(p[1]); C.open(); }
    else if (p[0] === 'photo' || p[0] === 'photomenu') C.openPhoto(p[0] === 'photomenu');
    else if (p[0] === 'sharephoto') OD.Kids.gate('Share a picture of the farm?', C.sharePhoto);
    else if (p[0] === 'savephoto') OD.Kids.gate('Save a picture of the farm?', C.savePhoto);
    else if (p[0] === 'menu') UI.openPause();
    else if (p[0] === 'open' || p[0] === 'back') { OD.Audio.play('click'); C.open(); }
    else return false;
    return true;
  };
  var pause0 = UI.openPause;
  UI.openPause = function () {
    pause0.apply(this, arguments);
    var col = document.querySelector('#modal-box .col'), ref = col && col.querySelector('[data-ui="journey"]');
    if (col) { var w = document.createElement('div'); w.innerHTML = UI.btn('decor', '', '', 'open', false, null, 'Decorate my farm'); col.insertBefore(w.firstChild, ref || null); w.innerHTML = UI.btn('decor', '', '', 'photomenu', false, null, 'Farm photo'); col.insertBefore(w.firstChild, ref || null); }
  };

  /* ---------- drawing ---------- */
  /* each thing is drawn once on a small canvas (moving ones: 12 pictures of their movement, the pinwheel 24; 6 pixels for each game pixel fits both camera sizes); on the farm only the pictures are laid down */
  var pics = {}, PX = 6, L0 = 8, T0 = 24, W0 = 32, H0 = 44;
  C.draw = function (ctx, id, x, y, t, near) {
    var it = D.items[id], STEPS = it.steps || 12, f = it.loop ? Math.floor((t / it.loop + x * 0.37 + y * 0.21) % 1 * STEPS) : 0, key = id + f, n = none;
    if (id === 'fence') { n = near; key += [near(-1, 0), near(1, 0), near(0, -1), near(0, 1)].map(Number).join(''); }
    var c = pics[key];
    if (!c) { c = pics[key] = document.createElement('canvas'); c.width = W0 * PX; c.height = H0 * PX; var g = c.getContext('2d'); g.scale(PX, PX); A[id](g, L0, T0, f / STEPS * (it.loop || 0), n); }
    ctx.drawImage(c, x * TS - L0, y * TS - T0, W0, H0);
  };
  C.sprites = function (ctx, area, t, push, live) {
    var s = S(); if (!s || area.id !== 'farm' || G().mode !== 'play') return;
    var put = C.get(s).put, R = OD.Render, Z = R.Z(), x0 = R.camX() - 24, y0 = R.camY() - 24, x1 = R.camX() + OD.VIEW_W / Z + 24, y1 = R.camY() + OD.VIEW_H / Z + 40;
    Object.keys(put).forEach(function (k) { var q = xy(k), id = put[k], it = D.items[id]; if (live && (q.x * TS < x0 || q.x * TS > x1 || q.y * TS < y0 || q.y * TS > y1)) return; push(it.flat ? q.y * TS - 2 : q.y * TS + 14, function () { C.draw(ctx, id, q.x, q.y, t, near(put, k)); }, !!it.flat); });
    if (!live || !C.mode || !D.items[C.mode] || UI.isOpen()) return;
    var tg = G().player.target(), good = ok(tg);
    push(1e5, function () { ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = good ? '#7cc05a' : '#d8443a'; ctx.fillRect(tg.x * TS, tg.y * TS, TS, TS); ctx.globalAlpha = 0.7; C.draw(ctx, C.mode, tg.x, tg.y, t, near(put, tg.x + ',' + tg.y)); ctx.restore(); }, true);
  };
  var lights0 = OD.World.extraLights;
  OD.World.extraLights = function (area, s) {
    var out = lights0.apply(this, arguments) || []; if (!s || !area || area.id !== 'farm' || !s.decor) return out;
    return out.concat(Object.keys(s.decor.put).filter(function (k) { return D.items[s.decor.put[k]].light; }).map(function (k) { var q = xy(k); return { x: q.x * TS + 8, y: q.y * TS - 6, r: 30, k: 0.9 }; }));
  };

  /* ---------- hooks ---------- */
  var start0 = G().start;
  G().start = function (state) { C.stop(); var r = start0.apply(this, arguments), s = S(); if (s && (!state || !s.decor)) s.decor = C.fresh(); ver++;
    if (s && s.look && D.shirts.some(function (q) { return q.id === s.look.shirt; }) && !s.decor.shirts[s.look.shirt]) s.look = OD.Look.clean(Object.assign({}, s.look, { shirt: '' }));      /* a bought shirt belongs to its farm */ return r; };
  var from0 = G().fromSaveData;
  G().fromSaveData = function (d) { var s = from0.apply(this, arguments); if (s) s.decor = C.read(d && d.decor); return s; };
})(window.OD);
