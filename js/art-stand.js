/* Oasis Days — v4.6 "The Farm Stand": the pictures (original pixel art, outline dark brown #3b2418, no black).
 *   the post before it is built (a stake, a pile of planks, a little board)
 *   the stand: a wooden counter on legs, six small crates that show what lies in them, a striped cloth roof in
 *   your colour, and a sign with your stamp on top of the roof. */
(function (OD) {
  'use strict';
  var TS = OD.TILE, O = '#3b2418', Art = OD.StandArt = {};
  function R(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function cfg() { return OD.STAND; }
  function colour(id) { var list = cfg().colours; return list.filter(function (q) { return q.id === id; })[0] || list[0]; }

  /* the four stamps, 7 x 7 dots each */
  var STAMPS = {
    palm: ['.#.#.#.', '#.###.#', '.#.#.#.', '#..#..#', '...#...', '...#...', '..###..'],
    sun: ['...#...', '.#...#.', '..###..', '#.###.#', '..###..', '.#...#.', '...#...'],
    camel: ['.....#.', '..#..##', '.###.#.', '#####..', '#####..', '#...#..', '#...#..'],
    wave: ['.......', '.#...#.', '#.#.#.#', '...#...', '.#...#.', '#.#.#.#', '...#...']
  };
  Art.STAMPS = STAMPS;
  Art.stamp = function (ctx, x, y, id, c, k) {
    var rows = STAMPS[id] || STAMPS.palm; k = k || 1; ctx.fillStyle = c;
    rows.forEach(function (row, j) { for (var i = 0; i < row.length; i++) if (row[i] === '#') ctx.fillRect(x + i * k, y + j * k, k, k); });
  };

  function post(ctx, x, y, h) { R(ctx, x - 0.5, y - h, 3, h + 1, O); R(ctx, x, y - h + 0.5, 2, h, '#9a6a3a'); R(ctx, x, y - h + 0.5, 1, h, '#c8945a'); }

  /* nothing built yet: a stake, planks to build with, a little board */
  Art.drawSite = function (ctx, X, Y) {
    R(ctx, X + 1, Y + 14, 14, 1.5, 'rgba(59,36,24,0.25)');
    post(ctx, X + 11, Y + 14, 14);
    R(ctx, X + 8, Y + 1, 7, 5, O); R(ctx, X + 8.5, Y + 1.5, 6, 4, '#e8d4a8'); R(ctx, X + 10, Y + 3, 3, 1, '#9a6a3a');      // the board
    for (var i = 0; i < 3; i++) {                                                                                         // three planks
      R(ctx, X + 0.5, Y + 6 + i * 3, 10, 3, O); R(ctx, X + 1, Y + 6.5 + i * 3, 9, 2, i % 2 ? '#b8884e' : '#c99c5c'); R(ctx, X + 1, Y + 6.5 + i * 3, 9, 0.5, '#e0bc7c');
    }
  };
  /* the stand. crates: [{ crop, n }]; brand: { stamp, colour } */
  Art.drawStand = function (ctx, X, Y, t, crates, brand) {
    var col = colour(brand && brand.colour), i, x0 = X - 4, w = 24;
    R(ctx, x0 + 1, Y + 14, w - 2, 2, 'rgba(59,36,24,0.25)');
    post(ctx, x0 + 1, Y + 14, 27); post(ctx, x0 + w - 3, Y + 14, 27);                           // the two poles of the roof
    R(ctx, x0 + 4, Y + 9, 2, 6, O); R(ctx, x0 + w - 6, Y + 9, 2, 6, O);                          // the legs of the counter
    R(ctx, x0, Y + 3, w, 8, O); R(ctx, x0 + 0.5, Y + 3.5, w - 1, 7, '#b8884e');                   // the counter
    R(ctx, x0 + 0.5, Y + 3.5, w - 1, 1.5, '#e0bc7c'); R(ctx, x0 + 0.5, Y + 9.5, w - 1, 1, '#8a5e32');
    for (i = 6; i < w - 2; i += 6) R(ctx, x0 + i, Y + 5, 0.5, 4.5, '#8a5e32');                    // board joints
    for (i = 0; i < cfg().crates; i++) {                                                         // six crates in two rows; a full one shows its crop
      var cx = x0 + 1.5 + (i % 3) * 7, cy = Y - 3.5 + Math.floor(i / 3) * 3.5, c = crates && crates[i], def = c && OD.Stand.def(c.crop);
      R(ctx, cx, cy, 6.5, 4, O); R(ctx, cx + 0.5, cy + 0.5, 5.5, 3, col.a); R(ctx, cx + 0.5, cy + 2.5, 5.5, 1, 'rgba(59,36,24,0.25)');
      if (def && c.n > 0) { R(ctx, cx + 1, cy - 0.5, 4.5, 1.5, def.color || '#8fb84a'); R(ctx, cx + 1.5, cy - 1, 1.5, 0.5, def.color || '#8fb84a'); R(ctx, cx + 3.5, cy - 1, 1.5, 0.5, def.color || '#8fb84a'); R(ctx, cx + 1.5, cy - 0.5, 1, 0.5, 'rgba(255,255,255,0.45)'); }
      else R(ctx, cx + 1, cy + 0.5, 4.5, 1, 'rgba(59,36,24,0.35)');
    }
    R(ctx, x0 - 1.5, Y - 15, w + 3, 6, O);                                                       // the cloth roof, striped in your colour
    for (i = 0; i < w + 2; i += 3) R(ctx, x0 - 1 + i, Y - 14.5, Math.min(3, w + 2 - i), 5, (i / 3) % 2 ? col.b : col.a);
    R(ctx, x0 - 1, Y - 14.5, w + 2, 1, 'rgba(255,255,255,0.35)');
    for (i = 0; i < w + 2; i += 3) { var sway = Math.sin((t || 0) * 1.6 + i) > 0.3 ? 0.5 : 0; R(ctx, x0 - 1 + i, Y - 9.5, Math.min(3, w + 2 - i), 1.5 + sway, (i / 3) % 2 ? col.b : col.a); R(ctx, x0 - 1 + i, Y - 8 + sway, Math.min(3, w + 2 - i), 0.5, O); }
    R(ctx, X + 2.5, Y - 24, 11, 10, O); R(ctx, X + 3, Y - 23.5, 10, 9, '#f6ead0'); R(ctx, X + 3, Y - 15.5, 10, 1, '#d8c49a');      // the sign with your stamp, up on the roof where a customer does not hide it
    Art.stamp(ctx, X + 4.5, Y - 23, brand && brand.stamp, col.a, 1);
  };
  Art.sprites = function (ctx, area, t, push) {
    var D = cfg();
    if (area.id !== D.area) return;
    var s = OD.Game.state, st = s && s.stand, X = D.post.x * TS, Y = D.post.y * TS;
    push(Y + 14, function () { if (st && st.built) Art.drawStand(ctx, X, Y, t, st.crates, st.brand); else Art.drawSite(ctx, X, Y); });
  };
})(window.OD);
