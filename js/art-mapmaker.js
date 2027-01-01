/* Oasis Days — v5.7: Wren's maps (drawn from the real places), her little camp, a lost page and the map stand (our own art; ink #3b2418, never black). */
(function (OD) {
  'use strict';
  var A = OD.ArtMap = {}, O = '#3b2418', T = OD.MapT, TS = OD.TILE, D = OD.MAPMAKER;
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function dot(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  var WET = [T.WATER, T.DRY, T.SPRING, T.BROKEN], EDGE = [T.FENCE, T.DUNE, T.WALL, T.CLIFF];
  var HOUSE = [T.TENT, T.STALL, T.STORE, T.SHELTER, T.HOUSE, T.TEA, T.FORGE, T.KEEPER, T.BARN, T.COOP];
  function kind(t) { return WET.indexOf(t) >= 0 ? 'wet' : EDGE.indexOf(t) >= 0 ? 'edge' : HOUSE.indexOf(t) >= 0 ? 'house' + t : t === T.FIELD ? 'field' : ''; }
  var FILL = { wet: '#8fc0c8', edge: '#dcc08a', field: '#cfa873', house: '#d98a62' };
  /* one place as an ink drawing: c = the size of a tile; mark = { x, y } draws a red cross */
  A.sketch = function (g, id, X, Y, c, mark) {
    var a = OD.Areas[id], x, y, k, t, px, py, ink = Math.max(1, c * 0.14);
    R(g, X, Y, a.w * c, a.h * c, '#f6e8c4');
    for (y = 0; y < a.h; y++) for (x = 0; x < a.w; x++) {
      t = a.tiles[y * a.w + x]; k = kind(t); px = X + x * c; py = Y + y * c; if (!k) continue;
      R(g, px, py, c + 0.5, c + 0.5, FILL[k.replace(/\d+/, '')]);
      if (k === 'field') R(g, px, py + c * 0.45, c, ink * 0.7, '#a87c4a');
    }
    for (y = 0; y < a.h; y++) for (x = 0; x < a.w; x++) {
      t = a.tiles[y * a.w + x]; k = kind(t); px = X + x * c; py = Y + y * c;
      if (k && k !== 'field') {
        var col = k === 'wet' ? '#3f7d8c' : O, same = function (dx, dy) { return !a.inside(x + dx, y + dy) || kind(a.tiles[(y + dy) * a.w + x + dx]) === k; };
        if (!same(0, -1)) R(g, px, py, c, ink, col); if (!same(0, 1)) R(g, px, py + c - ink, c, ink, col);
        if (!same(-1, 0)) R(g, px, py, ink, c, col); if (!same(1, 0)) R(g, px + c - ink, py, ink, c, col);
      }
      if (t === T.PALM || t === T.GHAF) { var r = c * (t === T.GHAF ? 1.05 : 0.5); R(g, px + c * 0.4, py + c * 0.4, c * 0.2, c * 0.7, O); dot(g, px + c / 2, py + c * 0.3, r + ink, O); dot(g, px + c / 2, py + c * 0.3, r, '#7fa858'); }
      else if (t === T.ROCK) { dot(g, px + c / 2, py + c / 2, c * 0.36, O); dot(g, px + c / 2, py + c / 2, c * 0.36 - ink, '#c9b59a'); }
      else if (t === T.BRIDGE) { R(g, px + c * 0.15, py, c * 0.7, c, O); R(g, px + c * 0.15 + ink, py, c * 0.7 - ink * 2, c, '#c8945a'); }
      else if (t === T.WELL) { dot(g, px + c / 2, py + c / 2, c * 0.42, O); dot(g, px + c / 2, py + c / 2, c * 0.24, '#8fc0c8'); }
      else if (t === T.EXIT) R(g, px, py, c, c, '#f6e8c4');
    }
    g.strokeStyle = O; g.lineWidth = Math.max(1.5, c * 0.2); g.strokeRect(X, Y, a.w * c, a.h * c);
    if (mark) {
      var mx = X + (mark.x + 0.5) * c, my = Y + (mark.y + 0.5) * c, s = Math.max(8, c * 0.75); g.lineCap = 'round';
      [[s * 0.75, '#fff8e8'], [s * 0.38, '#c8352a']].forEach(function (q) { g.strokeStyle = q[1]; g.lineWidth = q[0]; g.beginPath(); g.moveTo(mx - s, my - s); g.lineTo(mx + s, my + s); g.moveTo(mx + s, my - s); g.lineTo(mx - s, my + s); g.stroke(); });
    }
  };
  /* the whole map, 640 x 330; n = how many pages are back */
  A.PLACE = { farm: [18, 158, 6], path: [240, 180, 8], village: [452, 180, 8], falaj: [240, 30, 8] };
  A.map = function (g, n, who) {
    R(g, 0, 0, 640, 330, '#ecd6a4'); g.strokeStyle = '#b08a52'; g.lineWidth = 6; g.strokeRect(3, 3, 634, 324); g.textAlign = 'center'; g.textBaseline = 'middle';
    R(g, 316, 145, 8, 36, '#d2b27a'); R(g, 209, 236, 32, 8, '#d2b27a'); R(g, 399, 236, 54, 8, '#d2b27a');
    g.fillStyle = O; g.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif'; g.fillText('The Oasis', 114, 44);
    g.font = '18px "Trebuchet MS", Verdana, sans-serif'; g.fillText('drawn by Wren', 114, 73); g.fillText('and ' + who, 114, 96, 200);
    D.pages.forEach(function (p, i) {
      var q = A.PLACE[p.area], a = OD.Areas[p.area], w = a.w * q[2], h = a.h * q[2];
      if (i < n) A.sketch(g, p.area, q[0], q[1], q[2]);
      else { R(g, q[0], q[1], w, h, '#e2c88f'); g.strokeStyle = '#a07c48'; g.lineWidth = 2; g.setLineDash([7, 6]); g.strokeRect(q[0], q[1], w, h); g.setLineDash([]); g.fillStyle = '#a07c48'; g.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif'; g.fillText('?', q[0] + w / 2, q[1] + h / 2); }
      g.fillStyle = O; g.font = 'bold 19px "Trebuchet MS", Verdana, sans-serif'; if (p.area === 'falaj') g.fillText(p.title, q[0] + w / 2, 18); else g.fillText(p.title, q[0] + w / 2, q[1] + h + 13);
    });
    var cx = 532, cy = 84; [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(function (d, i) {      // the compass
      var l = i ? 34 : 46; g.fillStyle = i ? '#b98a4a' : '#c8352a'; g.strokeStyle = O; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + d[0] * l, cy + d[1] * l); g.lineTo(cx + d[1] * 9, cy - d[0] * 9); g.lineTo(cx - d[1] * 9, cy + d[0] * 9); g.closePath(); g.fill(); g.stroke();
    });
    g.fillStyle = O; g.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif'; g.fillText('N', cx, cy - 58);
  };
  /* Wren on her rug with her rolls of paper and a lantern */
  A.camp = function (g, x, y, t) {
    R(g, x - 1, y + 9, 18, 7, O); R(g, x, y + 10, 16, 5, '#4fa9ae'); R(g, x, y + 12, 16, 1, '#fff0dc');
    OD.Art.human(g, x + 8, y + 12, 'wren', 'down', -1, 'sit', t);
    R(g, x - 5, y + 8, 7, 3, O); R(g, x - 4.5, y + 8.5, 6, 2, '#fff0cc'); R(g, x - 4, y + 5.5, 6, 3, O); R(g, x - 3.5, y + 6, 5, 2, '#f3dca6');
    R(g, x + 15, y + 5, 5, 8, O); R(g, x + 16, y + 6.5, 3, 4.5, '#ffd25a'); R(g, x + 17, y + 7.5, 1, 2.5, '#fff6c0'); R(g, x + 16.5, y + 3.5, 2, 1.5, O);
  };
  A.page = function (g, x, y, t) {
    var b = Math.sin(t * 2.2) * 0.8; R(g, x + 3, y + 12, 10, 1.5, 'rgba(59,36,24,0.25)'); y += b;
    R(g, x + 2.5, y + 2.5, 11, 9, O); R(g, x + 3, y + 3, 10, 8, '#fff2cf'); R(g, x + 4, y + 5, 4, 0.8, '#3f7d8c'); R(g, x + 7, y + 6, 4, 0.8, '#3f7d8c'); R(g, x + 4.5, y + 8, 2, 1.8, '#d98a62'); R(g, x + 9.5, y + 8, 1, 1, '#c8352a'); R(g, x + 11, y + 3, 2, 2, '#e6cf98');
    var k = (t * 0.7) % 1; if (k < 0.5) { var s = Math.sin(k * 2 * Math.PI) * 2.5; R(g, x + 13 - s, y + 2, s * 2, 0.8, '#ffffff'); R(g, x + 12.6, y + 2.4 - s, 0.8, s * 2, '#ffffff'); }
  };
  /* the map stand for the farm */
  OD.ArtDecor.mapstand = function (g, X, Y) {
    R(g, X + 1, Y + 13.5, 14, 2, 'rgba(59,36,24,0.25)');
    [2, 11.5].forEach(function (x) { R(g, X + x, Y - 9, 2.5, 24, O); R(g, X + x + 0.5, Y - 8.5, 1.5, 23, '#a8743f'); });
    R(g, X - 1, Y - 9.5, 18, 15, O); R(g, X - 0.5, Y - 9, 17, 14, '#c8945a'); R(g, X + 0.5, Y - 8, 15, 12, '#f6e8c4');
    R(g, X + 0.5, Y - 2, 15, 1.5, '#8fc0c8'); R(g, X + 2, Y - 6.5, 3, 2.5, O); R(g, X + 2.5, Y - 6, 2, 1.5, '#d98a62'); R(g, X + 11, Y - 6.5, 3, 3, '#7fa858'); R(g, X + 2, Y + 0.5, 4, 2.5, '#cfa873'); R(g, X + 7.5, Y - 7, 1, 10, '#d2b27a'); R(g, X + 10.5, Y + 0.5, 1, 3, '#c8352a'); R(g, X + 9.5, Y + 1.5, 3, 1, '#c8352a');
  };
})(window.OD);
