/* Oasis Days — v4.5 "The Living Oasis", part 2: the finishing pass over the ground of every place.
 * Drawn once with the ground (no cost per frame), shaped by our own small noise (AO.noise):
 *   GRASS EDGES  a grass patch is no longer a flat blot: blades stand up along its top edge,
 *                light and dark blades and a few dry straws sit inside it, where the noise makes it thick.
 * (Long dune crest lines were tried too and dropped: on this small scale they read as cracks.)
 * Only pictures change. Edit the numbers in OD.GROUND. */
(function (OD) {
  'use strict';
  var TS = OD.TILE, Art = OD.Art, AO = OD.ArtOasis, D = OD.Depth;
  OD.GROUND = {
    grass: { edge: 0.6, inside: 0.1, straw: 0.025 }
  };
  var Ground = OD.Ground = { stats: {} };
  if (!AO || !D || !AO.noise || !AO.share) return;
  var vn = AO.noise, hash = Art.hash, mix = AO.mix;
  function f(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }

  function grassAt(area, wx, wy) { return AO.share(area, wx + 0.5, wy + 0.5, 'g') + (vn(wx, wy, 4, 771) - 0.5) * 0.5 > 0.5; }
  /* blades may only stand on open ground: grass, sand or the foot of a palm; never on a path, a fence, water, steps... */
  function soft(area, wx, wy) {
    var T = OD.MapT, tx = Math.floor(wx / TS), ty = Math.floor(wy / TS); if (!area.inside(tx, ty)) return false;
    var t = area.get(tx, ty);
    return (t === T.GRASS || t === T.SAND || t === T.PALM) && AO.share(area, wx + 0.5, wy + 0.5, 'p') < 0.3;
  }
  Ground.soft = soft;
  Ground.grass = function (ctx, area) {
    var C = OD.GROUND.grass, G = AO.mutedGrass(), W = area.w * TS, H = area.h * TS, n = 0, x, y, any = false;
    // only the tiles on or beside grass can carry a blade: the rest of the place is skipped (a first visit stays quick)
    var near = new Uint8Array(area.w * area.h), tx, ty, dx, dy;
    for (ty = 0; ty < area.h; ty++) for (tx = 0; tx < area.w; tx++) if (area.get(tx, ty) === OD.MapT.GRASS) { any = true;
      for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) if (area.inside(tx + dx, ty + dy)) near[tx + dx + (ty + dy) * area.w] = 1; }
    if (!any) return 0;
    var memo = new Int8Array(W * H);                                   // is this pixel grass? asked several times per pixel
    function isGrass(px, py) { var k = px + py * W, v = memo[k]; if (!v) { v = memo[k] = grassAt(area, px, py) ? 1 : -1; } return v === 1; }
    var lightB = mix(G[3], '#f4f0b0', 0.35), darkB = mix(G[0], '#24402c', 0.35), straw = mix(G[3], '#e8d48a', 0.6);
    for (y = 3; y < H - 1; y++) for (x = 1; x < W - 1; x++) {
      if (!near[(x >> 4) + (y >> 4) * area.w]) { x |= 15; continue; }
      if (!isGrass(x, y) || !soft(area, x, y) || !soft(area, x + 1, y) || !soft(area, x, y - 2)) continue;
      var r = hash(x, y, 1411);
      if (!isGrass(x, y - 1)) {                                   // the top edge: blades stand up over the sand
        if (r < C.edge) { var tall = 1 + Math.floor(hash(x, y, 1412) * 2.4) * 0.5, lean = hash(x, y, 1413) < 0.3 ? 0.5 : 0;
          f(ctx, x + lean, y - tall, 0.5, tall, r < C.edge * 0.45 ? lightB : G[1]); f(ctx, x, y, 0.5, 0.5, darkB); n++; }
        continue;
      }
      if (!AO.grassAt(x, y, G) || !AO.grassAt(x, y - 1, G)) continue;           // the painted grass has small holes: nothing grows there
      var thick = vn(x, y, 7, 1414);
      if (thick > 0.55 && r < C.inside) { f(ctx, x, y - 1, 0.5, 1.5, lightB); f(ctx, x + 0.5, y, 0.5, 0.5, darkB); n++; }       // a lit blade with its shade
      else if (thick < 0.35 && r < C.inside * 0.6) { f(ctx, x, y, 1, 0.5, darkB); n++; }                                           // a thin spot
      else if (r > 1 - C.straw) { f(ctx, x, y - 1, 0.5, 1, straw); f(ctx, x + 0.5, y - 1.5, 0.5, 1, straw); n++; }                  // a dry straw
    }
    return n;
  };

  var ground0 = D.ground;
  D.ground = function (ctx, area) {
    ground0.apply(this, arguments);
    var st = { grass: 0 };
    try { st.grass = Ground.grass(ctx, area); } catch (e) { st.error = String(e); }
    Ground.stats[area.id] = st;
  };
})(window.OD);
