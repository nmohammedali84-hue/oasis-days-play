/* Oasis Days — v4.8 "The Season Fair": the pictures (original pixel art, outline dark brown #3b2418, no black).
 *   the fair board: two posts and a plank board; a ribbon is pinned on it for every kind of ribbon you have won
 *   (in the colour of your best one). On the fair day: bunting above it and a basket with the season's show crop.
 *   four 16 x 16 ribbon icons (ribbon_gold, ribbon_silver, ribbon_bronze, ribbon_green) */
(function (OD) {
  'use strict';
  var TS = OD.TILE, O = '#3b2418', Art = OD.FairArt = {};
  function R(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function cfg() { return OD.FAIR; }
  var KINDS = ['carrot', 'watermelon', 'dates', 'pumpkin', 'camel'];

  /* a prize ribbon: a strip with a swallow tail and a bright seal. k = the size of one dot (5 x 8 dots) */
  Art.rosette = function (ctx, x, y, a, b, k) {
    var o = k / 2;
    R(ctx, x, y, 5 * k, 6 * k, O); R(ctx, x, y + 6 * k, 2 * k, 2 * k, O); R(ctx, x + 3 * k, y + 6 * k, 2 * k, 2 * k, O);
    R(ctx, x + o, y + o, 5 * k - 2 * o, 6 * k - o, a); R(ctx, x + o, y + 6 * k, 2 * k - 2 * o, 2 * k - o, a); R(ctx, x + 3 * k + o, y + 6 * k, 2 * k - 2 * o, 2 * k - o, a);
    R(ctx, x + 1.5 * k, y + 1.5 * k, 2 * k, 2 * k, b); R(ctx, x + o, y + 4.5 * k, 5 * k - 2 * o, o, b);
  };
  /* best: { kind: ribbon id } for the rosettes; show: the season's show crop on the fair day, or null */
  Art.drawBoard = function (ctx, X, Y, t, best, show) {
    var x0 = X - 4, w = 24, i;
    R(ctx, x0 + 1, Y + 14, w - 2, 2, 'rgba(59,36,24,0.25)');
    [x0 + 1, x0 + w - 4].forEach(function (px) { R(ctx, px, Y - 12, 3, 27, O); R(ctx, px + 0.5, Y - 11.5, 2, 26, '#9a6a3a'); R(ctx, px + 0.5, Y - 11.5, 1, 26, '#c8945a'); });      // two posts
    R(ctx, x0, Y - 9, w, 15, O); R(ctx, x0 + 0.5, Y - 8.5, w - 1, 14, '#d8b070');                                  // the board
    R(ctx, x0 + 0.5, Y - 8.5, w - 1, 1.5, '#ecd09a'); R(ctx, x0 + 0.5, Y - 1.5, w - 1, 0.5, '#b08a54'); R(ctx, x0 + 0.5, Y + 4.5, w - 1, 1, '#b08a54');
    R(ctx, x0 + 3, Y - 7, 18, 3, O); R(ctx, x0 + 3.5, Y - 6.5, 17, 2, '#f6ead0'); R(ctx, x0 + 5, Y - 6, 14, 1, '#b8443a');      // the title strip
    var won = KINDS.filter(function (k) { return best && best[k]; });
    if (!won.length) { R(ctx, x0 + 8, Y - 2.5, 8, 6.5, O); R(ctx, x0 + 8.5, Y - 2, 7, 5.5, '#f6ead0'); R(ctx, x0 + 10, Y - 0.5, 4, 0.5, '#9a6a3a'); R(ctx, x0 + 10, Y + 1, 4, 0.5, '#9a6a3a'); }      // a notice: nothing won yet
    won.forEach(function (k, n) {
      var rb = cfg().ribbons.filter(function (q) { return q.id === best[k]; })[0];
      Art.rosette(ctx, x0 + 2 + n * 4.2, Y - 3, rb.a, rb.b, 0.75);
    });
    if (!show) return;
    for (i = 0; i < 7; i++) {                                                                                    // bunting between the posts
      var bx = x0 + 1.5 + i * 3.2, sw = Math.sin((t || 0) * 3 + i) > 0.4 ? 0.5 : 0, c = ['#b8443a', '#e0a820', '#2a8c8a', '#5f9a3e'][i % 4];
      R(ctx, bx, Y - 13, 2.5, 0.5, O); R(ctx, bx, Y - 12.5, 2.5, 2 + sw, c); R(ctx, bx + 0.5, Y - 10.5 + sw, 1.5, 1, c);
    }
    var col = (OD.CROPS[show] && OD.CROPS[show].color) || '#e8862a';                                             // a basket with the show crop
    R(ctx, x0 + 7, Y + 8, 10, 6, O); R(ctx, x0 + 7.5, Y + 8.5, 9, 5, '#c99c5c'); R(ctx, x0 + 7.5, Y + 10.5, 9, 0.5, '#8a5e32'); R(ctx, x0 + 7.5, Y + 12, 9, 0.5, '#8a5e32');
    R(ctx, x0 + 8.5, Y + 5.5, 7, 3.5, O); R(ctx, x0 + 9, Y + 6, 6, 3, col); R(ctx, x0 + 9.5, Y + 6.5, 1.5, 1, 'rgba(255,255,255,0.5)');
  };
  Art.best = function (s) {
    var out = {};
    KINDS.forEach(function (k) { var rb = cfg().ribbons.filter(function (q) { return OD.Fair.count(s, k, q.id) > 0; })[0]; if (rb) out[k] = rb.id; });
    return out;
  };
  Art.sprites = function (ctx, area, t, push) {
    var D = cfg().spot;
    if (area.id !== D.area) return;
    var s = OD.Game.state, X = D.x * TS, Y = D.y * TS;
    push(Y + 14, function () { Art.drawBoard(ctx, X, Y, t, s ? Art.best(s) : null, s && OD.Fair.isDay(s) ? OD.Fair.show(s).crop : null); });
  };

  var icon0 = OD.Art.icon;
  OD.Art.icon = function (ctx, id, opt) {
    var m = typeof id === 'string' && /^ribbon_(\w+)$/.exec(id), rb = m && cfg().ribbons.filter(function (q) { return q.id === m[1]; })[0];
    if (rb) { ctx.clearRect(0, 0, 16, 16); Art.rosette(ctx, 3, 0, rb.a, rb.b, 2); return; }
    return icon0.apply(this, arguments);
  };
})(window.OD);
