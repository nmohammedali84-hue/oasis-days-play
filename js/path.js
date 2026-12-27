/* Oasis Days — v4.5 "The Living Oasis", part 5: one shared way-finder for everybody who walks to a goal.
 * A* on the tile grid (4 directions, a small binary heap, straight runs preferred so people do not zigzag).
 *   OD.Path.find(area, from, to)  -> the tiles to step on, one by one (without the start); [to] when there is no way
 * The goal tile itself may be solid (a neighbour walks "to" a door). Ways are remembered per place, and forgotten
 * as soon as anything in that place becomes solid or free (a new building, a cleared rock): the old way-finder in
 * world.js kept its ways for ever, so a neighbour could walk through something built later. */
(function (OD) {
  'use strict';
  var Path = OD.Path = { cache: {}, sig: {}, stats: { finds: 0, hits: 0, expanded: 0 } };
  Path.CHECK_EVERY = 1;      // seconds of game time between two looks at "did this place change?"
  function now() { return OD.Game ? OD.Game.time || 0 : 0; }
  /* a short text that changes when any tile of the place changes between solid and free */
  Path.signature = function (area) {
    var h = 0, x, y;
    for (y = 0; y < area.h; y++) for (x = 0; x < area.w; x++) h = (h * 31 + (area.solid(x, y) ? 1 : 2)) | 0;
    return area.w + 'x' + area.h + ':' + h;
  };
  function fresh(area) {
    var t = now(), s = Path.sig[area.id];
    if (s && t >= s.at && t - s.at < Path.CHECK_EVERY) return;
    var sg = Path.signature(area);
    if (!s || s.sig !== sg) Path.cache[area.id] = {};
    Path.sig[area.id] = { sig: sg, at: t };
  }
  Path.forget = function (areaId) { if (areaId) { delete Path.cache[areaId]; delete Path.sig[areaId]; } else { Path.cache = {}; Path.sig = {}; } };
  Path.find = function (area, a, b) {
    fresh(area);
    var store = Path.cache[area.id] || (Path.cache[area.id] = {}), key = a.x + ',' + a.y + '>' + b.x + ',' + b.y;
    Path.stats.finds++;
    if (store[key]) { Path.stats.hits++; return store[key].slice(); }
    var out = Path.search(area, a, b) || [{ x: b.x, y: b.y }];
    store[key] = out;
    return out.slice();
  };
  /* the search itself: null when there is no way */
  Path.search = function (area, a, b) {
    var W = area.w, H = area.h, N = W * H;
    // a goal between two tiles (a seat on the majlis rug) has no tile way: the walker goes straight there, as before
    if (a.x !== Math.floor(a.x) || a.y !== Math.floor(a.y) || b.x !== Math.floor(b.x) || b.y !== Math.floor(b.y)) return null;
    if (a.x < 0 || a.y < 0 || a.x >= W || a.y >= H || b.x < 0 || b.y < 0 || b.x >= W || b.y >= H) return null;
    var start = a.x + a.y * W, goal = b.x + b.y * W;
    if (start === goal) return [];
    var g = new Float32Array(N), from = new Int32Array(N), dir = new Int8Array(N), done = new Uint8Array(N), i;
    for (i = 0; i < N; i++) { g[i] = Infinity; from[i] = -1; }
    var heap = [], cost = [];                      // a binary heap of tiles, ordered by cost
    function push(n, c) { var k = heap.length; heap.push(n); cost.push(c); while (k > 0) { var p = (k - 1) >> 1; if (cost[p] <= c) break; heap[k] = heap[p]; cost[k] = cost[p]; k = p; } heap[k] = n; cost[k] = c; }
    function pop() {
      var top = heap[0], n = heap.pop(), c = cost.pop(), len = heap.length, k = 0;
      if (len) { for (;;) { var l = 2 * k + 1, r = l + 1, m = l; if (l >= len) break; if (r < len && cost[r] < cost[l]) m = r; if (cost[m] >= c) break; heap[k] = heap[m]; cost[k] = cost[m]; k = m; } heap[k] = n; cost[k] = c; }
      return top;
    }
    var DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
    g[start] = 0; dir[start] = -1; push(start, 0);
    while (heap.length) {
      var c = pop(); if (done[c]) continue; done[c] = 1; Path.stats.expanded++;
      if (c === goal) break;
      var cx = c % W, cy = (c - cx) / W;
      for (var d = 0; d < 4; d++) {
        var nx = cx + DX[d], ny = cy + DY[d]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        var n = nx + ny * W; if (done[n] || (n !== goal && area.solid(nx, ny))) continue;
        var ng = g[c] + 1 + (dir[c] >= 0 && dir[c] !== d ? 0.001 : 0);      // a turn costs a hair more: straight runs win a tie
        if (ng < g[n]) { g[n] = ng; from[n] = c; dir[n] = d; push(n, ng + Math.abs(nx - b.x) + Math.abs(ny - b.y)); }
      }
    }
    if (!(from[goal] >= 0)) return null;
    var out = [], k = goal, guard = N + 1;
    while (k !== start && k >= 0 && guard-- > 0) { out.unshift({ x: k % W, y: Math.floor(k / W) }); k = from[k]; }
    return out;
  };
  /* how many turns a way has (the tests use it) */
  Path.turns = function (a, way) {
    var n = 0, px = a.x, py = a.y, pd = null;
    way.forEach(function (q) { var d = (q.x - px) + ',' + (q.y - py); if (pd !== null && d !== pd) n++; pd = d; px = q.x; py = q.y; });
    return n;
  };
})(window.OD);
