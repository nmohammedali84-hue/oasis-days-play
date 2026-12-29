/* Oasis Days — v2.5 "Oasis in 3D": a model of the whole oasis you can turn and zoom, opened from the
 * map screen ("3D view"). The five places sit where they really are (the Farm west of the Oasis Path,
 * the Souq Village east, the Falaj north, the Palm Grove north of the Falaj). Every tile is a little
 * block: water lies low, fields and sand are flat, cliffs, dunes, walls and houses stand up, palms and
 * the ghaf are small trees. You and your camel are marked with pins. Places you have not opened yet are
 * shown in grey mist.
 * Drawn with the plain 2D canvas (no library, nothing from outside): a turning camera (yaw), a fixed
 * tilt, painter's order. It only redraws while it moves, so it costs nothing when still. */
(function (OD) {
  'use strict';
  var M = OD.Map3D = { yaw: -0.6, zoom: 1, spin: true };
  var TS = OD.TILE, GAP = 3, PITCH = 0.62;
  var root = null, cv = null, ctx = null, blocks = null, places = null, raf = 0, last = 0, drag = null, dpr = 1;

  /* ---------- what each tile looks like: [height, top colour, side colour] ---------- */
  function look(T, t, area, x, y) {
    switch (t) {
      case T.WATER: case T.SPRING: return [-0.25, '#3f9cc4', '#2a6f94', 'water'];
      case T.SEA: return [-0.3, '#3fa6b8', '#22708c', 'water'];                       // v4.0 the Coast
      case T.WADI: return [-0.2, '#b3a68f', '#7c6b55'];                                  // v4.3 the Mountain Terraces
      case T.STONEWALL: return [0.35, '#c8bda8', '#8c8071'];
      case T.STEPS: return [0.12, '#d6ccb8', '#8c8071'];
      case T.RAINTANK: return [0.2, '#3f9cc4', '#8c8071', 'water'];
      case T.STONEHOUSE: return [1.4, '#c4a676', '#8c8071', 'roof'];
      case T.BOULDER: case T.LOOKOUT: case T.LOGHIVE: case T.SLUICE: return [0.5, '#aba08d', '#6b6055'];
      case T.PIT: return [0.05, '#835535', '#5a3a20'];
      case T.JETTY: return [0.1, '#b08048', '#6e4626'];
      case T.DHOW: return [0.9, '#8e6034', '#4a2e18', 'roof'];
      case T.HUT: case T.PEARLS: return [1.2, t === T.HUT ? '#c9a15a' : '#b8322a', t === T.HUT ? '#8a6232' : '#7e1f1a', 'roof'];
      case T.BOAT: case T.NETS: return [0.4, '#a8794a', '#6b4524'];
      case T.BRIDGE: return [0.08, '#a8743a', '#6e4a26'];
      case T.FIELD: return [0.05, (x + y) % 2 ? '#8a5a32' : '#7e5230', '#5a3a20'];
      case T.GRASS: return [0.06, (x * 7 + y * 3) % 5 ? '#79a84a' : '#6a9a40', '#4a7030'];
      case T.DRY: return [0.02, '#c8a46c', '#9a7a48'];
      case T.ROCK: return [0.55, '#9a9082', '#6e665a'];
      case T.DUNE: return [0.7 + ((x * 13 + y * 7) % 3) * 0.12, '#e2c088', '#b89058'];
      case T.CLIFF: return [1.5 + ((x * 5 + y * 11) % 3) * 0.2, '#a08060', '#6e5440'];
      case T.WALL: return [1.1, '#d8c09a', '#a88a64'];
      case T.FENCE: case T.PEN: case T.GATE: return [0.35, '#8a5a30', '#5a3a1e'];
      case T.TENT: return [1.3, '#4b3326', '#2e1f16', 'roof'];
      case T.HOUSE: case T.KEEPER: return [1.6, '#c8a070', '#94704a', 'roof'];
      case T.STORE: case T.BARN: case T.SHELTER: return [1.4, '#b07848', '#7a5230', 'roof'];
      case T.STALL: case T.TEA: case T.FORGE: return [1.0, '#c8463a', '#8a3028', 'roof'];
      case T.RUG: return [0.06, '#b8322a', '#7a2018'];
      case T.WELL: case T.TROUGH: case T.FEEDER: case T.POTS: case T.PRESS: case T.COMPOST: case T.TURNS: case T.SHADEPOST: case T.STANDPOST: case T.WORKPOST: case T.FAMILYPOST: return [0.45, '#b8a888', '#887a60'];
      case T.BROKEN: return [0.2, '#9a8a70', '#6a5e4a'];
      case T.SHRUB: return [0.35, '#5f8a3a', '#3f6028'];
      case T.EXIT: return [0.02, '#e9cf96', '#b89a68'];
      default: return [0.03, (x * 3 + y * 5) % 7 ? '#e6cc94' : '#dcc08a', '#b89a68'];
    }
  }
  /* where every place sits on the big model (tile units), lined up at their real doorways */
  function layout() {
    var A = OD.Areas, out = {};
    out.path = { x: 0, y: 0 };
    out.farm = { x: -A.farm.w - GAP, y: A.path.exits.west.y - A.farm.exits.east.y };
    out.village = { x: A.path.w + GAP, y: A.path.exits.east.y - A.village.exits.west.y };
    out.falaj = { x: A.path.exits.north.x - A.falaj.exits.south.x, y: -A.falaj.h - GAP };
    if (A.grove) out.grove = { x: out.falaj.x + A.falaj.exits.north.x - A.grove.exits.south.x, y: out.falaj.y - A.grove.h - GAP };
    if (A.terraces) out.terraces = { x: out.grove.x + A.grove.exits.north.x - A.terraces.exits.south.x, y: out.grove.y - A.terraces.h - GAP };      // v4.3
    if (A.coast) out.coast = { x: A.path.exits.south.x - A.coast.exits.north.x, y: A.path.h + GAP };      // v4.0
    return out;
  }
  function open(id) {
    var s = OD.Game.state;
    if (id === 'falaj') return OD.Chapters.unlocked('falaj', s);
    if (id === 'coast') return OD.Chapters.unlocked('coast', s);
    if (id === 'terraces') return OD.Chapters.unlocked('terraces', s);
    if (id === 'grove') return OD.Chapters.unlocked('grove', s);
    return true;
  }
  function build() {
    var A = OD.Areas, L = layout(), T = OD.MapT, list = [], s = OD.Game.state;
    places = [];
    Object.keys(L).forEach(function (id) {
      var a = A[id], o = L[id], fog = !open(id);
      places.push({ id: id, name: (OD.PLACES[id] || {}).name || id, cx: o.x + a.w / 2, cy: o.y + a.h / 2, fog: fog });
      for (var y = 0; y < a.h; y++) for (var x = 0; x < a.w; x++) {
        var t = a.get(x, y), lk = look(T, t, a, x, y);
        if (id === 'terraces') lk = [lk[0] + Math.max(0, Math.min(4, Math.floor((21 - y) / 4))) * 0.8, lk[1], lk[2], lk[3]];      // the mountain climbs, one step for each terrace
        var b = { x: o.x + x, y: o.y + y, h: lk[0], top: lk[1], side: lk[2], kind: lk[3], fog: fog, area: id };
        if (t === T.PALM || t === T.OLDPALM) {
          var dead = t === T.OLDPALM && !(s.grove && s.grove.palms[x + ',' + y] && s.grove.palms[x + ',' + y].alive);
          b.tree = { kind: 'palm', dead: dead }; b.h = 0.05; b.top = '#d8bc84';
        }
        if (t === T.GHAF) { b.tree = { kind: 'ghaf' }; b.h = 0.05; b.top = '#d8bc84'; }
        if (t === T.JUNIPER || (t === T.PIT && s.terraces && s.terraces.trees[x + ',' + y])) b.tree = { kind: 'ghaf' };
        list.push(b);
      }
    });
    // the farm's crops: a little green on planted plots
    var at = {}; list.forEach(function (b) { at[b.x + ',' + b.y] = b; });
    Object.keys(s.plots || {}).forEach(function (k) {
      var p = s.plots[k], q = k.split(','), b = at[(L.farm.x + (+q[0])) + ',' + (L.farm.y + (+q[1]))];
      if (p && p.crop && b) b.crop = true;
    });
    // neighbour heights, so hidden sides are never drawn
    list.forEach(function (b) { b.n = [at[b.x + ',' + (b.y - 1)], at[(b.x + 1) + ',' + b.y], at[b.x + ',' + (b.y + 1)], at[(b.x - 1) + ',' + b.y]]; });
    blocks = list;
    var xs = list.map(function (b) { return b.x; }), ys = list.map(function (b) { return b.y; });
    M.cx = (Math.min.apply(null, xs) + Math.max.apply(null, xs) + 1) / 2;
    M.cy = (Math.min.apply(null, ys) + Math.max.apply(null, ys) + 1) / 2;
    M.span = Math.max(Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys)) + 7;
  }

  /* ---------- the camera ---------- */
  var cs = 1, sn = 0, S = 10, OX = 0, OY = 0;
  function proj(x, y, z) {
    var dx = x - M.cx, dy = y - M.cy, xr = dx * cs - dy * sn, yr = dx * sn + dy * cs;
    return [OX + xr * S, OY + yr * S * Math.sin(PITCH) - z * S * Math.cos(PITCH) * 1.15, yr];
  }
  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    function c(v) { return Math.max(0, Math.min(255, Math.round(v * k))); }
    return 'rgb(' + c(r) + ',' + c(g) + ',' + c(b) + ')';
  }
  function poly(pts, fill) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
  function fogged(col, b) { return b.fog ? mixGrey(col) : col; }
  function mixGrey(col) {
    var m = /^rgb\((\d+),(\d+),(\d+)\)$/.exec(col), r, g, bl;
    if (m) { r = +m[1]; g = +m[2]; bl = +m[3]; } else { var n = parseInt(col.slice(1), 16); r = n >> 16; g = (n >> 8) & 255; bl = n & 255; }
    var y = (r + g + bl) / 3; return 'rgb(' + Math.round(y * 0.55 + 150 * 0.45) + ',' + Math.round(y * 0.55 + 150 * 0.45) + ',' + Math.round(y * 0.55 + 160 * 0.45) + ')';
  }
  /* corners of a tile top: 0 = (x,y) 1 = (x+1,y) 2 = (x+1,y+1) 3 = (x,y+1); sides: N E S W */
  var SIDE = [[0, 1], [1, 2], [2, 3], [3, 0]], NORM = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  function drawBlock(b) {
    var h = b.h, base = Math.min(0, h), c = [[b.x, b.y], [b.x + 1, b.y], [b.x + 1, b.y + 1], [b.x, b.y + 1]];
    var top = c.map(function (p) { return proj(p[0], p[1], h); });
    for (var i = 0; i < 4; i++) {
      var nx = NORM[i][0] * cs - NORM[i][1] * sn, ny = NORM[i][0] * sn + NORM[i][1] * cs;
      if (ny <= 0.001) continue;                                       // faces away from the camera
      var nb = b.n[i], nh = nb ? nb.h : -0.6;
      if (nh >= h) continue;                                           // hidden by the neighbour
      var a = c[SIDE[i][0]], z = c[SIDE[i][1]], lo = Math.max(base - 0.6, nh);
      var k = 0.72 + 0.18 * (-nx);                                     // light from the left
      poly([proj(a[0], a[1], h), proj(z[0], z[1], h), proj(z[0], z[1], lo), proj(a[0], a[1], lo)], fogged(shade(b.side, k), b));
    }
    var col = b.top;
    if (b.kind === 'water') col = (Math.floor(last / 400 + b.x + b.y) % 3) ? '#3f9cc4' : '#58b0d4';
    poly(top, fogged(col, b));
    if (b.kind === 'roof' && S > 6) { ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(top[0][0], top[0][1]); ctx.lineTo(top[2][0], top[2][1]); ctx.stroke(); }
    if (b.crop) { var m = proj(b.x + 0.5, b.y + 0.5, h + 0.25); ctx.fillStyle = fogged('#5aa84a', b); ctx.beginPath(); ctx.ellipse(m[0], m[1], S * 0.28, S * 0.18, 0, 0, 7); ctx.fill(); }
    if (b.tree) drawTree(b);
  }
  function drawTree(b) {
    var foot = proj(b.x + 0.5, b.y + 0.5, b.h), isPalm = b.tree.kind === 'palm', H = isPalm ? 3.2 : 1.8, crown = proj(b.x + 0.5, b.y + 0.5, b.h + H);
    ctx.strokeStyle = fogged('#6e4a2a', b); ctx.lineWidth = Math.max(1.5, S * (isPalm ? 0.16 : 0.26)); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(foot[0], foot[1]); ctx.lineTo(crown[0], crown[1]); ctx.stroke();
    if (isPalm) {
      var col = b.tree.dead ? '#8a6a3a' : '#4e8a34', col2 = b.tree.dead ? '#a8844a' : '#6cae44', droop = b.tree.dead ? 1.1 : 0.45;
      ctx.lineWidth = Math.max(1.2, S * 0.13);
      for (var i = 0; i < 8; i++) {
        var a = i / 8 * Math.PI * 2 + M.yaw, r = 1.15;
        var tip = proj(b.x + 0.5 + Math.cos(a) * r, b.y + 0.5 + Math.sin(a) * r, b.h + H - droop);
        var mid = proj(b.x + 0.5 + Math.cos(a) * r * 0.55, b.y + 0.5 + Math.sin(a) * r * 0.55, b.h + H + 0.2);
        ctx.strokeStyle = fogged(i % 2 ? col : col2, b);
        ctx.beginPath(); ctx.moveTo(crown[0], crown[1]); ctx.quadraticCurveTo(mid[0], mid[1], tip[0], tip[1]); ctx.stroke();
      }
    } else {
      ctx.fillStyle = fogged('#4a7a32', b); ctx.beginPath(); ctx.ellipse(crown[0], crown[1], S * 1.1, S * 0.7, 0, 0, 7); ctx.fill();
      ctx.fillStyle = fogged('#6a9a42', b); ctx.beginPath(); ctx.ellipse(crown[0] - S * 0.3, crown[1] - S * 0.25, S * 0.6, S * 0.38, 0, 0, 7); ctx.fill();
    }
  }
  function pin(x, y, z, col, label) {
    var p = proj(x, y, z), q = proj(x, y, z + 2.4);
    ctx.strokeStyle = '#3b2a1e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(q[0], q[1], Math.max(6, S * 0.5), 0, 7); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
    if (label) text(label, q[0], q[1] - Math.max(10, S * 0.8), 13);
  }
  function text(t, x, y, size, faint) {
    ctx.font = 'bold ' + size + 'px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
    var w = ctx.measureText(t).width + 14;
    ctx.fillStyle = faint ? 'rgba(60,60,70,0.75)' : 'rgba(43,29,20,0.82)'; roundRect(x - w / 2, y - size, w, size + 9, 6); ctx.fill();
    ctx.fillStyle = faint ? '#d8d8e0' : '#fff6c0'; ctx.fillText(t, x, y + 1);
  }
  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  function draw() {
    var W = cv.width / dpr, H = cv.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#f3dcae'); sky.addColorStop(1, '#c99a5a');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    cs = Math.cos(M.yaw); sn = Math.sin(M.yaw);
    // v2.5.2: the model fits the space under the toolbar (phones have little height)
    var bar = root && root.querySelector('.m3-bar'), top0 = bar ? bar.getBoundingClientRect().bottom + 6 : 0, avail = Math.max(80, H - top0);
    S = Math.min(W, avail * 1.6) / M.span * 0.98 * M.zoom; OX = W / 2; OY = top0 + avail / 2 + S * 1.6;
    // a soft desert floor under the whole oasis
    var r = M.span * 0.62, fl = [proj(M.cx - r, M.cy - r, -0.7), proj(M.cx + r, M.cy - r, -0.7), proj(M.cx + r, M.cy + r, -0.7), proj(M.cx - r, M.cy + r, -0.7)];
    poly(fl, 'rgba(214,176,120,0.55)');
    var order = blocks.slice().sort(function (a, b) { return (a.x + 0.5 - M.cx) * sn + (a.y + 0.5 - M.cy) * cs - ((b.x + 0.5 - M.cx) * sn + (b.y + 0.5 - M.cy) * cs); });
    order.forEach(drawBlock);
    var s = OD.Game.state, L = layout(), P = OD.Game.player;
    if (s.camel && L[s.camel.area] && !s.camel.riding) pin(L[s.camel.area].x + s.camel.x / TS, L[s.camel.area].y + s.camel.y / TS, 0.3, '#e8b030', s.camel.name);
    if (P && L[s.area]) pin(L[s.area].x + P.x / TS, L[s.area].y + P.y / TS, 0.3, '#e0402a', 'You');
    places.forEach(function (pl) { var p = proj(pl.cx, pl.cy, 3.5); text(pl.name + (pl.fog ? ' (locked)' : ''), p[0], p[1], Math.max(12, Math.min(18, S * 0.9)), pl.fog); });
  }
  function frame(t) {
    raf = 0; var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
    if (M.spin && !drag) M.yaw += dt * 0.18;
    draw();
    if (root && (M.spin || drag)) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && root) raf = requestAnimationFrame(frame); }
  function resize() {
    if (!cv) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(window.innerWidth * dpr); cv.height = Math.round(window.innerHeight * dpr);
    cv.style.width = window.innerWidth + 'px'; cv.style.height = window.innerHeight + 'px';
    kick();
  }

  /* ---------- open / close ---------- */
  M.open = function () {
    if (root) return;
    build();
    root = document.createElement('div'); root.id = 'map3d';
    root.innerHTML = '<canvas></canvas><div class="m3-bar"><b>The oasis in 3D</b><span class="m3-help">Drag to turn · wheel or pinch to zoom</span>' +
      '<button type="button" data-m3="left" aria-label="Turn left">⟲</button><button type="button" data-m3="right" aria-label="Turn right">⟳</button>' +
      '<button type="button" data-m3="in" aria-label="Zoom in">+</button><button type="button" data-m3="out" aria-label="Zoom out">−</button>' +
      '<button type="button" data-m3="close" class="m3-close" aria-label="Close">×</button></div>';
    document.body.appendChild(root);
    cv = root.querySelector('canvas'); ctx = cv.getContext('2d');
    M.spin = true; M.zoom = 1; last = 0;
    var pts = {};
    cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); pts[e.pointerId] = [e.clientX, e.clientY]; drag = { x: e.clientX, yaw: M.yaw, z: M.zoom, d: dist() }; M.spin = false; kick(); });
    cv.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId] || !drag) return; pts[e.pointerId] = [e.clientX, e.clientY];
      var ids = Object.keys(pts);
      if (ids.length >= 2 && drag.d) M.zoom = clampZ(drag.z * dist() / drag.d);
      else M.yaw = drag.yaw + (e.clientX - drag.x) * 0.01;
      kick();
    });
    function end(e) { delete pts[e.pointerId]; if (!Object.keys(pts).length) drag = null; else drag = { x: (pts[Object.keys(pts)[0]] || [0])[0], yaw: M.yaw, z: M.zoom, d: dist() }; kick(); }
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    function dist() { var k = Object.keys(pts); if (k.length < 2) return 0; var a = pts[k[0]], b = pts[k[1]]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }
    cv.addEventListener('wheel', function (e) { e.preventDefault(); M.zoom = clampZ(M.zoom * (e.deltaY < 0 ? 1.12 : 0.89)); M.spin = false; kick(); }, { passive: false });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-m3]'); if (!b) return;
      var a = b.getAttribute('data-m3'); M.spin = false;
      if (a === 'close') return M.close();
      if (a === 'left') M.yaw -= Math.PI / 8; if (a === 'right') M.yaw += Math.PI / 8;
      if (a === 'in') M.zoom = clampZ(M.zoom * 1.25); if (a === 'out') M.zoom = clampZ(M.zoom / 1.25);
      OD.Audio && OD.Audio.play && OD.Audio.play('click'); kick();
    });
    window.addEventListener('resize', resize); document.addEventListener('keydown', onKey, true);
    resize(); kick();
    if (OD.Audio && OD.Audio.play) OD.Audio.play('map');
  };
  function clampZ(z) { return Math.max(0.6, Math.min(4, z)); }
  function onKey(e) {
    if (!root) return;
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); M.close(); }
    else if (e.key === 'ArrowLeft') { M.yaw -= 0.2; M.spin = false; kick(); e.stopPropagation(); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { M.yaw += 0.2; M.spin = false; kick(); e.stopPropagation(); e.preventDefault(); }
  }
  M.close = function () {
    if (!root) return;
    if (raf) cancelAnimationFrame(raf); raf = 0;
    window.removeEventListener('resize', resize); document.removeEventListener('keydown', onKey, true);
    root.remove(); root = null; cv = null; ctx = null; blocks = null; drag = null;
  };
  M.isOpen = function () { return !!root; };
  M.blockCount = function () { return blocks ? blocks.length : 0; };
  M.drawNow = function () { if (root) draw(); };

  /* the "3D view" button on the map screen */
  var extra0 = OD.UI.onModalClickExtra;
  OD.UI.onModalClickExtra = function (a, arg) { if (a === 'map3d') { M.open(); return true; } return extra0 ? extra0(a, arg) : false; };
})(window.OD);
