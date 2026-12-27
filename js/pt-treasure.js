/* Oasis Days — v1.9 pastime 5: OLD TREASURES. Opens with the first old map piece (from the
 * majlis riddles). Uncle Saeed gives you a shovel (a new slot in the item bar). Each map piece
 * shows one place around the oasis with an X; dig there with the shovel. The four finds — a
 * pottery jar, old coins, a pearl and a brass coffee pot — go on the Oasis Museum shelf in
 * your tent, each with a one-line story. Digging costs no energy; digging in the wrong place
 * only tells you which way the map points. Numbers, places and stories: OD.TREASURE2. */
(function (OD) {
  'use strict';
  var PT = OD.Pastimes, UI = OD.UI, TR = OD.TREASURE2, btn = UI.btn, T = OD.MapT;
  function S() { return OD.Game.state; }
  function esc(x) { return OD.esc(String(x)); }
  var $ = function (id) { return document.getElementById(id); };
  var TG = PT.Treasure = PT.games.treasures = {};
  TG.why = function (s) { var P = PT.get(s); return Object.keys(P.maps.found).length >= TR.finds.length ? 'Your museum is complete — every old treasure is found!' : ''; };
  TG.open = function () { TG.openMap(); };

  /* the shovel: one more slot in the item bar (empty until Uncle Saeed gives it to you) */
  OD.HOTBAR.push({ id: 'shovel', kind: 'shovel' });
  var refresh0 = UI.refreshHotbar;
  UI.refreshHotbar = function () {
    refresh0.apply(this, arguments);
    var s = S(), i = OD.slotIndex('shovel'), b = document.querySelectorAll('#hotbar .slot')[i];
    if (s && b) { var has = PT.get(s).maps.shovel; b.classList.toggle('empty', !has); b.classList.toggle('locked-slot', !has); b.title = has ? OD.t('shovel') : 'Shovel (Uncle Saeed gives it with the first old map piece)'; }
  };

  /* a scarecrow is never put on top of a treasure the map shows */
  if (OD.Fauna && OD.Fauna.canPlace) {
    var canPlace0 = OD.Fauna.canPlace;
    OD.Fauna.canPlace = function (x, y) { var s = S(); return canPlace0.apply(this, arguments) && !(s && TG.left(s).some(function (f) { return f.spot.area === 'farm' && f.spot.x === x && f.spot.y === y; })); };
  }
  TG.revealed = function (s) { var P = PT.get(s); return TR.finds.slice(0, P.maps.pieces); };
  TG.left = function (s) { var P = PT.get(s); return TG.revealed(s).filter(function (f) { return !P.maps.found[f.id]; }); };
  /* ground you can dig: open sand, grass or a field tile, not a building or water */
  TG.diggable = function (area, x, y) {
    var A = OD.Areas[area]; if (!A || !A.inside(x, y)) return false;
    var t = A.get(x, y);
    return (t === T.SAND || t === T.GRASS || t === T.FIELD) && !A.solid(x, y);
  };
  TG.dig = function (s, tg) {
    var area = s.area;
    if (!TG.diggable(area, tg.x, tg.y)) { UI.toast('plain', { t: 'You cannot dig here. Try open sand.' }, 'warn'); return 'none'; }
    OD.Game.player.actT = 1;
    var hit = TG.left(s).filter(function (f) { return f.spot.area === area && f.spot.x === tg.x && f.spot.y === tg.y; })[0];
    OD.Game.burst(tg, ['#ecd29a', '#d8b979', '#c9a066'], 8, -1.2);
    if (hit) return TG.find(s, hit, tg);
    OD.Audio.play('dig');
    var near = TG.left(s).filter(function (f) { return f.spot.area === area; })[0], other = TG.left(s)[0], msg;
    if (near) {
      var dx = near.spot.x - tg.x, dy = near.spot.y - tg.y, d = Math.max(Math.abs(dx), Math.abs(dy));
      var dir = (dy < 0 ? 'north' : (dy > 0 ? 'south' : '')) + (dx && dy ? '-' : '') + (dx > 0 ? 'east' : (dx < 0 ? 'west' : ''));
      msg = 'Only sand. ' + (d <= 2 ? 'The X is very close — just ' + dir + ' of here!' : 'The map points ' + dir + ' of here.');
    } else if (other) msg = 'Only sand here. Your map shows a place in ' + OD.PLACES[other.spot.area].name + '.';
    else msg = TG.revealed(s).length ? 'Only sand. Solve more riddles in the majlis for the next map piece.' : 'Only sand.';
    UI.toast('plain', { t: msg });
    return 'dig';
  };
  TG.find = function (s, f, tg) {
    var P = PT.get(s);
    if (P.maps.found[f.id]) return null;
    P.maps.found[f.id] = s.day;
    s.coins += TR.coinsPerFind; OD.Game.stat('earned', TR.coinsPerFind);
    var all = TR.finds.every(function (x) { return P.maps.found[x.id]; });
    if (all) s.coins += TR.allBonus;
    PT.played('treasures'); PT.setBest('treasures', Object.keys(P.maps.found).length);
    P.paid.treasures = s.day;
    if (tg && OD.Game.burst) OD.Game.burst(tg, ['#fff6c0', '#f2c04a', '#ffffff'], 14, -2);
    OD.Audio.play('ptWin');
    if (OD.Save) OD.Save.request('treasure');
    if (OD.Game.state === s && OD.Game.mode === 'play') TG.showFind(f, all);
    return 'treasure';
  };
  TG.showFind = function (f, all) {
    UI.open('ptfind', '<h2>You found: ' + esc(f.name) + '!</h2><canvas id="pt-find" width="96" height="96"></canvas>' +
      '<p class="sub">' + esc(f.story) + '</p><p class="sub small"><b>+' + TR.coinsPerFind + ' coins.</b> It goes on the Oasis Museum shelf in your tent.' + (all ? ' <b>The museum is complete: +' + TR.allBonus + ' coins!</b>' : '') + '</p>' +
      '<div class="row">' + btn('close', 'ok', 'primary') + btn('ptmap', '', '', null, false, null, 'Map') + '</div>');
    var cv = $('pt-find'); if (cv) { var g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.setTransform(4, 0, 0, 4, 16, 16); OD.ArtPT.ICONS[f.icon](g); g.setTransform(1, 0, 0, 1, 0, 0); }
  };

  /* ---------- the map: four torn pieces, each a small view of one place with an X ---------- */
  TG.openMap = function () {
    var s = S(), P = PT.get(s);
    var cells = TR.finds.map(function (f, k) {
      var got = k < P.maps.pieces, found = P.maps.found[f.id];
      return '<div class="pt-piece' + (got ? '' : ' missing') + (found ? ' found' : '') + '"><canvas class="pt-piece-cv" data-k="' + k + '" width="144" height="112"></canvas>' +
        '<div class="small">' + (got ? '<b>' + esc(OD.PLACES[f.spot.area].name) + '</b>: ' + esc(f.clue) + (found ? ' <b>(found: ' + esc(f.name) + ')</b>' : '') : 'Piece ' + (k + 1) + ': still missing.') + '</div></div>';
    }).join('');
    UI.open('ptmap', '<h2>Old map pieces (' + P.maps.pieces + '/' + TR.finds.length + ')</h2><p class="sub small">Stand next to the X, face it, choose the <b>shovel</b> in the item bar and press Use. More pieces come from right answers at the majlis.</p>' +
      '<div class="pt-map">' + cells + '</div><div class="row">' + btn('close', 'close', 'primary') + (P.maps.shovel ? '' : '') + '</div>');
    document.querySelectorAll('#modal-box .pt-piece-cv').forEach(function (cv) {
      var k = +cv.getAttribute('data-k'); TG.drawPiece(cv.getContext('2d'), TR.finds[k], k < P.maps.pieces, P.maps.found[TR.finds[k].id]);
    });
  };
  /* a piece: parchment, the place around the spot (9 x 7 tiles) and a red X */
  TG.drawPiece = function (g, f, got, found) {
    var W = 144, H = 112;
    g.fillStyle = '#ecd9a8'; g.fillRect(0, 0, W, H);
    if (got) {
      var area = OD.Areas[f.spot.area], th = OD.Render.thumb(area, 1), k = th.width / (area.w * 16);
      var sx = (f.spot.x - 4) * 16 * k, sy = (f.spot.y - 3) * 16 * k, sw = 9 * 16 * k, sh = 7 * 16 * k;
      g.globalAlpha = 0.85; g.drawImage(th, sx, sy, sw, sh, 4, 4, W - 8, H - 8); g.globalAlpha = 1;
      g.fillStyle = 'rgba(236,217,168,0.35)'; g.fillRect(4, 4, W - 8, H - 8);              // faded, like old paper
      var cx = 4 + (4.5 / 9) * (W - 8), cy = 4 + (3.5 / 7) * (H - 8);
      g.strokeStyle = found ? '#3a8a3a' : '#c8281a'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 7, cy - 7); g.lineTo(cx + 7, cy + 7); g.moveTo(cx + 7, cy - 7); g.lineTo(cx - 7, cy + 7); g.stroke();
    } else {
      g.fillStyle = '#d8c290'; g.fillRect(4, 4, W - 8, H - 8); g.fillStyle = '#b89a60'; g.font = 'bold 40px serif'; g.textAlign = 'center'; g.fillText('?', W / 2, H / 2 + 14); g.textAlign = 'left';
    }
    // torn edges
    g.fillStyle = '#4a3020';
    for (var x = 0; x < W; x += 6) { g.fillRect(x, 0, 6, (x * 7) % 4); g.fillRect(x, H - (x * 5) % 4, 6, 4); }
    for (var y = 0; y < H; y += 6) { g.fillRect(0, y, (y * 3) % 4, 6); g.fillRect(W - (y * 7) % 4, y, 4, 6); }
  };
})(window.OD);
