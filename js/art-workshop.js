/* Oasis Days — v4.7 "The Workshop": the pictures (original pixel art, outline dark brown #3b2418, no black).
 *   the post before it is built (a stake, a little board, a pile of mud bricks)
 *   the workshop: a small mud-brick room open at the front under a palm-frond roof; a shelf with up to three jars
 *   in the colour of what is being made (a ready one twinkles), a clay pot and a basket below
 *   five 16 x 16 icons for the goods */
(function (OD) {
  'use strict';
  var TS = OD.TILE, O = '#3b2418', Art = OD.WorkshopArt = {};
  function R(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function cfg() { return OD.WORKSHOP; }

  function brick(ctx, x, y) { R(ctx, x, y, 5, 3.5, O); R(ctx, x + 0.5, y + 0.5, 4, 2.5, '#cda873'); R(ctx, x + 0.5, y + 0.5, 4, 0.5, '#e2c58f'); }
  /* nothing built yet: a stake with a little board, mud bricks to build with */
  Art.drawSite = function (ctx, X, Y) {
    R(ctx, X + 1, Y + 14, 14, 1.5, 'rgba(59,36,24,0.25)');
    R(ctx, X + 11.5, Y, 3, 15, O); R(ctx, X + 12, Y + 0.5, 2, 14, '#9a6a3a'); R(ctx, X + 12, Y + 0.5, 1, 14, '#c8945a');      // the stake
    R(ctx, X + 8, Y + 1, 7, 5, O); R(ctx, X + 8.5, Y + 1.5, 6, 4, '#e8d4a8'); R(ctx, X + 10, Y + 3, 3, 1, '#9a6a3a');          // the board
    brick(ctx, X + 0.5, Y + 11); brick(ctx, X + 5, Y + 11); brick(ctx, X + 2.5, Y + 8); brick(ctx, X + 7, Y + 8); brick(ctx, X + 4.5, Y + 5);
  };
  /* the workshop. jobs: [{ id, ready }] (what stands on the three shelves); day: today */
  Art.drawShop = function (ctx, X, Y, t, jobs, day) {
    var x0 = X - 5, w = 26, i, j;
    R(ctx, x0 + 1, Y + 14, w - 2, 2, 'rgba(59,36,24,0.25)');
    R(ctx, x0, Y - 10, w, 25, O); R(ctx, x0 + 0.5, Y - 9.5, w - 1, 24, '#cda873');                // the mud-brick walls
    R(ctx, x0 + 0.5, Y - 9.5, 2, 24, '#e2c58f'); R(ctx, x0 + w - 2.5, Y - 9.5, 2, 24, '#a9844f');
    for (j = 0; j < 4; j++) for (i = (j % 2) * 3; i < w - 5; i += 6) R(ctx, x0 + 2.5 + i, Y - 7 + j * 6.5, 3, 0.5, '#b08a54');
    R(ctx, x0 + 3, Y - 6, w - 6, 16, O); R(ctx, x0 + 3.5, Y - 5.5, w - 7, 15, '#6a4628');          // the open front, cool and dim inside
    R(ctx, x0 + 3.5, Y + 7.5, w - 7, 2, '#8a6238');
    R(ctx, x0 + 3.5, Y + 1, w - 7, 1.5, '#c8945a'); R(ctx, x0 + 3.5, Y + 2.5, w - 7, 0.5, O);       // the shelf
    for (i = 0; i < cfg().shelves; i++) {                                                         // a jar for every batch
      var jx = x0 + 5 + i * 6, jy = Y - 4, job = jobs && jobs[i], g = job && OD.Workshop.good(job.id);
      if (!g) { R(ctx, jx + 1, jy + 4.5, 3, 0.5, 'rgba(226,197,143,0.35)'); continue; }
      R(ctx, jx, jy, 5, 5, O); R(ctx, jx + 0.5, jy + 0.5, 4, 4, g.color); R(ctx, jx + 1, jy + 1, 1, 2.5, 'rgba(255,255,255,0.4)');
      R(ctx, jx + 1, jy - 1.5, 3, 2, O); R(ctx, jx + 1.5, jy - 1, 2, 1, '#e8d4a8');
      if (day >= job.ready && Math.sin((t || 0) * 4 + i * 2) > -0.2) { R(ctx, jx + 2, jy - 5, 1, 3, '#fff6c0'); R(ctx, jx + 1, jy - 4, 3, 1, '#fff6c0'); }      // ready: a little twinkle
    }
    R(ctx, x0 + 5, Y + 4, 6.5, 5.5, O); R(ctx, x0 + 5.5, Y + 4.5, 5.5, 4.5, '#b8683a'); R(ctx, x0 + 6, Y + 5, 1, 2.5, '#d88a58'); R(ctx, x0 + 6.5, Y + 3.5, 3.5, 1, O);      // a clay pot
    R(ctx, x0 + 14, Y + 5, 7.5, 4.5, O); R(ctx, x0 + 14.5, Y + 5.5, 6.5, 3.5, '#d8b070'); R(ctx, x0 + 16.5, Y + 5.5, 0.5, 3.5, '#a8803e'); R(ctx, x0 + 19, Y + 5.5, 0.5, 3.5, '#a8803e');      // a basket
    R(ctx, x0 + 15, Y + 4.5, 5.5, 1, '#8fb84a');
    R(ctx, x0 - 2, Y - 16, w + 4, 7, O);                                                          // the palm-frond roof
    for (i = 0; i < w + 3; i += 2) R(ctx, x0 - 1.5 + i, Y - 15.5, Math.min(2, w + 3 - i), 6, (i / 2) % 2 ? '#8ea04a' : '#a9b85e');
    R(ctx, x0 - 1.5, Y - 15.5, w + 3, 1, 'rgba(255,255,255,0.3)');
    for (i = 0; i < w + 3; i += 2) { var len = 1 + ((i * 7) % 3) * 0.5, fw = Math.min(2, w + 3 - i); R(ctx, x0 - 1.5 + i, Y - 9, fw, len, (i / 2) % 2 ? '#7c8c3c' : '#94a44e'); R(ctx, x0 - 1.5 + i, Y - 9 + len, fw, 0.5, O); }
  };
  Art.sprites = function (ctx, area, t, push) {
    var D = cfg();
    if (area.id !== D.area) return;
    var s = OD.Game.state, w = s && s.workshop, X = D.post.x * TS, Y = D.post.y * TS;
    push(Y + 14, function () { if (w && w.built) Art.drawShop(ctx, X, Y, t, w.jobs, s.day); else Art.drawSite(ctx, X, Y); });
  };

  /* ---------- the icons ---------- */
  function jar(ctx, c, dark) {
    R(ctx, 5, 1, 6, 3, O); R(ctx, 6, 2, 4, 1, '#e8d4a8');
    R(ctx, 3, 4, 10, 11, O); R(ctx, 4, 5, 8, 9, c); R(ctx, 4, 12, 8, 2, dark); R(ctx, 5, 6, 1, 5, 'rgba(255,255,255,0.45)');
  }
  Art.goodIcon = function (ctx, id) {
    if (id === 'pickles') { jar(ctx, '#a8cc5c', '#7fa83e'); R(ctx, 7, 6, 2, 7, '#4f8a34'); R(ctx, 10, 7, 1, 6, '#4f8a34'); R(ctx, 7, 8, 2, 1, '#7fb84a'); }
    else if (id === 'tomatoPaste') { jar(ctx, '#c8402c', '#9a2c1e'); R(ctx, 6, 8, 5, 3, '#f6ead0'); R(ctx, 8, 9, 1, 1, '#c8402c'); }
    else if (id === 'datePaste') { jar(ctx, '#7a4a22', '#5a3416'); R(ctx, 6, 8, 5, 3, '#f6ead0'); R(ctx, 7, 9, 3, 1, '#b8601c'); }
    else if (id === 'mintTin') {                                                   // a round tin with a leaf on it
      R(ctx, 2, 4, 12, 11, O); R(ctx, 3, 5, 10, 9, '#2a8c8a'); R(ctx, 3, 5, 10, 2, '#6cc8c0'); R(ctx, 3, 12, 10, 2, '#1f5f5e');
      R(ctx, 6, 8, 4, 3, '#bfe6a0'); R(ctx, 7, 7, 2, 5, '#bfe6a0'); R(ctx, 8, 8, 1, 3, '#4f9a58');
    } else {                                                                       // loomi: a little cloth bag of dark dried limes
      R(ctx, 3, 6, 10, 9, O); R(ctx, 4, 7, 8, 7, '#e8d4a8'); R(ctx, 4, 12, 8, 2, '#c9b07c'); R(ctx, 5, 4, 6, 3, O); R(ctx, 6, 5, 4, 2, '#d8c49a');
      R(ctx, 5, 3, 3, 3, O); R(ctx, 6, 4, 1, 1, '#8a6a3a'); R(ctx, 8, 2, 3, 3, O); R(ctx, 9, 3, 1, 1, '#a8834e'); R(ctx, 6, 9, 4, 3, '#8a6a3a'); R(ctx, 7, 10, 1, 1, '#b8945a');
    }
  };
  var icon0 = OD.Art.icon;
  OD.Art.icon = function (ctx, id, opt) {
    if (OD.Workshop.good(id) && !(opt && opt.seed)) { ctx.clearRect(0, 0, 16, 16); Art.goodIcon(ctx, id); return; }
    return icon0.apply(this, arguments);
  };
})(window.OD);
