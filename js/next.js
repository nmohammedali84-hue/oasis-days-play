/* Oasis Days — v3.4 "What next?": a palm-leaf button (H key / tap) that shows the ONE next step on any day and
 * points the yellow arrow at it, so a child is never stuck (2026-12-11 child playtest: no tips after day 1, a ripe
 * crop on day 4 and nothing said so). Also: new pastimes wait until your first sale and open one per day at most. */
(function (OD) {
  'use strict';
  var N = OD.Next = { ARROW_SECS: 14 }, TS = OD.TILE;
  function S() { return OD.Game.state; }
  function plots(s) { var st = OD.Game.plotStore(s.area); return st ? Object.keys(st).map(function (k) { var q = k.split(','); return { x: +q[0], y: +q[1], p: st[k] }; }) : []; }
  function near(list, p) { var b = null, bd = 1e9; list.forEach(function (q) { var d = Math.abs(q.x * TS + 8 - p.x) + Math.abs(q.y * TS + 8 - p.y); if (d < bd) { bd = d; b = q; } }); return b; }
  function pt(q) { return q ? { x: q.x * TS + 8, y: q.y * TS + 8 } : null; }
  function exitTo(area, toward) { var ex = OD.Map.exits[OD.Camel.way(area, toward).side]; return ex ? { x: ex.x * TS + 8, y: ex.y * TS + 8 } : null; }
  /* the one next step: { text, target } */
  N.step = function () {
    var s = S(), p = OD.Game.player; if (!s || !p) return null;
    var h = s.minute / 60, P = plots(s), farm = s.area === 'farm';
    if (s.energy < 15 || h >= 22) return farm ? { text: 'You are tired. Sleep in your tent: your crops grow while you sleep.', target: OD.Map.tent ? { x: (OD.Map.tent.x + 1) * TS, y: (OD.Map.tent.y + 1) * TS } : null }
      : { text: 'It is late. Go home to the farm and sleep.', target: exitTo(s.area, 'path') || exitTo(s.area, 'farm') };
    var ripe = P.filter(function (q) { return q.p.crop && OD.cropRipe(q.p.crop) && !q.p.sand; });
    if (ripe.length) return { text: 'Your crops are ready! Face them and press SPACE to harvest.', target: pt(near(ripe, p)) };
    var dry = P.filter(function (q) { return q.p.crop && !q.p.wet && !OD.cropRipe(q.p.crop); });
    if (dry.length) return s.water > 0 ? { text: 'Some crops are thirsty. Water them with your can.', target: pt(near(dry, p)) }
      : { text: 'Your can is empty. Fill it at the water, then water your crops.', target: OD.Tutorial && OD.Tutorial.target ? OD.Tutorial.target(OD.Game, 'tipRefill') : null };
    var empty = P.filter(function (q) { return !q.p.crop && !q.p.sand && !q.p.weed; });
    var seeds = OD.CROP_ORDER.some(function (c) { return (s.seeds[c] || 0) > 0; });
    if (empty.length && seeds && h < 18) return { text: 'Plant seeds in your dug soil.', target: pt(near(empty, p)) };
    if (farm && s.camel.fedDay !== s.day && s.camel.area === 'farm') return { text: 'Say hello to ' + s.camel.name + ' and feed her at her trough.', target: OD.Map.feeder ? { x: OD.Map.feeder.x * TS + 8, y: OD.Map.feeder.y * TS + 8 } : { x: s.camel.x, y: s.camel.y - 14 } };
    var carried = OD.Inv.total(s.bag) + (s.store ? OD.Inv.total(s.store) : 0);
    if (carried >= 4 && h < 18 && s.area !== 'terraces') {      // v4.3: up there the terraces come first
      if (s.area === 'village') return { text: 'Sell your crops at Uncle Saeed\'s stall, or bring an order to a neighbour.', target: OD.Map.stall ? { x: (OD.Map.stall.x + 1) * TS, y: (OD.Map.stall.y + 2) * TS } : null };
      return { text: 'Take your crops to the Souq Village to sell them (east, past the Oasis Path). Ride ' + s.camel.name + ' to carry more!', target: exitTo(s.area, 'path') || exitTo(s.area, 'village') };
    }
    if (s.area === 'terraces' && OD.Terraces) {            // v4.3
      var tr = OD.Terraces.get(s), D4 = OD.TERRACES, A4 = OD.Areas.terraces, tree = function (f) { return near(OD.Terraces.PITS.filter(function (q) { return f(tr.trees[q.x + ',' + q.y], q); }), p); };
      var ripe4 = tree(function (o) { return OD.Terraces.ripe(o); }); if (ripe4) return { text: 'The fruit is ready! Face the tree and pick it.', target: pt(ripe4) };
      var open4 = Object.keys(D4.walls).filter(function (w) { return !OD.Terraces.sound(s, w) && s.materials.stone >= OD.Terraces.cost(s, w); })[0];
      if (open4) return { text: 'You have enough stones. Mend the ' + D4.walls[open4].name + ' terrace wall.', target: pt(near(A4.tilesOf('section', open4), p)) };
      if (tr.damaged) return { text: 'The ' + D4.walls[tr.damaged].name + ' terrace wall is loose. Bring ' + D4.mendDamage + ' stones to mend it.', target: pt(near(A4.tilesOf('section', tr.damaged), p)) };
      if (OD.Terraces.thirsty(s).length && tr.tank) return { text: 'Your mountain trees are thirsty. Open the gate of the rain tank at the top.', target: pt({ x: 1, y: 3 }) };
      var pit4 = tree(function (o, q) { return !o && OD.Terraces.sound(s, OD.Terraces.wallOf(q.y)); });
      if (pit4 && (s.seeds.fig || s.seeds.pomegranate)) return { text: 'Plant a tree in an empty stone pit.', target: pt(pit4) };
      if (!Object.keys(tr.walls).length) return { text: 'Collect ' + D4.walls.w1.stones + ' stones for the lowest wall. You have ' + s.materials.stone + '. Boulders in the wadi give stones too.', target: tr.boulders.b3 ? null : pt({ x: 21, y: 17 }) };
      if (pit4 && s.coins >= D4.price.fig) return { text: 'Umm Suhail sells fig and pomegranate saplings for the empty pits.', target: pt({ x: 7, y: 20 }) };
    }
    if (s.area === 'coast' && OD.Coast) {                  // v4.0
      var c = OD.Coast.get(s), own = OD.COAST.pearls.some(function (q) { return (c.pearls[q.id] || 0) > 1; });
      if (c.trip || !OD.Coast.why(s)) return { text: c.trip ? 'The dhow waits for you at the end of the jetty.' : 'Walk out on the jetty to the dhow and dive for pearls.', target: { x: 14 * TS, y: 12 * TS + 8 } };
      if (own) return { text: 'Sell your pearls to Bu Saif under the red awning.', target: { x: 23 * TS + 8, y: 4 * TS + 8 } };
    }
    if (farm && OD.Shade && OD.Season.id(s) === 'summer' && OD.Shade.canBuild(s) && h < 19) {      // v4.4: summer, and the next step of the shade house is paid for
      var sp = OD.SHADE.post; return { text: 'It is summer. Build the ' + OD.Shade.next(s).name.toLowerCase() + ' at the post by the lower field.', target: pt(sp) };
    }
    var m = OD.Chapters && OD.Chapters.active(s)[0];
    if (m) return { text: 'Your next mission: ' + OD.Chapters.text(s, m) + '.', target: null };
    if (farm && OD.Stand && OD.Stand.built(s) && h >= 6 && h < 16 && !OD.Stand.total(s) && OD.CROP_ORDER.some(function (c) { return OD.Stand.sellable(c) && OD.Inv.carried(s, c) > 0; })) {      // v4.6: an empty stand and crops in the bag
      return { text: 'Your farm stand is empty. Put some of your harvest on it: neighbours pay more than the souq.', target: pt(OD.STAND.post) };
    }
    if (farm && OD.Workshop && OD.Workshop.built(s) && OD.Workshop.readyCount(s) > 0 && h < 19) {      // v4.7: goods wait on the shelf
      return { text: OD.Workshop.readyCount(s) === 1 ? 'A good is ready in your workshop. Collect it, then sell it.' : 'Goods are ready in your workshop. Collect them, then sell them.', target: pt(OD.WORKSHOP.post) };
    }
    if (h >= 19) return { text: 'A good day! Sleep in your tent when you are ready.', target: farm && OD.Map.tent ? { x: (OD.Map.tent.x + 1) * TS, y: (OD.Map.tent.y + 1) * TS } : null };
    return { text: 'Clear more weeds and rocks to make your field bigger, then plant.', target: null };
  };
  /* show it: a short card in the tip box and the arrow for ARROW_SECS seconds */
  N.show = function () {
    var g = OD.Game; if (g.mode !== 'play' || !g.state || OD.UI.isOpen()) return null;
    var st = N.step(); if (!st) return null;
    N.forced = { text: st.text, target: st.target, until: g.time + N.ARROW_SECS, area: g.state.area };
    OD.UI.hideSpeech();                                    // v3.4.3: one voice at a time
    OD.Audio.play('chime');
    return st;
  };
  var tip0 = OD.Tutorial.tip, target0 = OD.Tutorial.target;
  OD.Tutorial.tip = function (game) {
    var f = N.forced;
    if (f && game && game.state && game.time < f.until && game.state.area === f.area) {
      var now = N.step();                                  // v3.4.1: follow the farm, so a finished step moves on at once
      if (now) { f.text = now.text; f.target = now.target; }      // v3.4.3: the target too, every frame (3 thirsty crops: the arrow moves to the next one)
      return { key: 'nextStep', vars: { t: f.text } };
    }
    return tip0.apply(this, arguments);
  };
  OD.Tutorial.target = function (game, key) { if (key === 'nextStep') return N.forced ? N.forced.target : null; return target0.apply(this, arguments); };
  OD.TEXT.nextStep = '{t}';

  /* v3.4.1: in the first week the morning words stay short; the rest is behind the leaf button */
  N.SHORT_DAYS = 7;
  var hint0 = OD.Oasis.morningHint;
  OD.Oasis.morningHint = function (s) {
    if (s && s.day <= N.SHORT_DAYS && !(OD.isSelfTest && !OD.testPace)) return 'Not sure what to do? Press the green leaf (H).';
    return hint0.apply(this, arguments);
  };
  var say0 = OD.Weather.saying;
  if (say0) OD.Weather.saying = function (s) {
    var t = say0.apply(this, arguments);
    if (s && s.day <= N.SHORT_DAYS && !(OD.isSelfTest && !OD.testPace)) var m1 = String(t).match(/^[^.!?]*[.!?]/); if (m1) t = m1[0];   // one sentence (no look-behind: older Safari)
    return t;
  };

  /* v3.4.3: nothing "found in the soil" on the first day (one thing at a time) */
  var dig0 = OD.World.dig;
  OD.World.dig = function (s, tg, force) { if (!force && s && s.day === 1 && !(OD.isSelfTest && !OD.testPace)) return null; return dig0.apply(this, arguments); };

  /* the button and the H key */
  function addButton() {
    var box = document.querySelector('#hud-top .hud-btns'); if (!box || document.getElementById('btn-next')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'btn-next'; b.className = 'hud-btn'; b.title = 'What next? (H)';
    b.innerHTML = '<span class="leaf">🌿</span> What next?';
    b.addEventListener('click', function () { N.show(); });
    box.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addButton); else addButton();
  window.addEventListener('keydown', function (e) { if (e.code === 'KeyH' && !e.repeat && !(OD.UI && OD.UI.isOpen())) { N.show(); e.preventDefault(); } });

  /* new pastimes wait for your first sale and open one per day at most */
  var PT = OD.Pastimes;
  if (PT) {
    var unl0 = PT.unlocked;
    PT.unlocked = function (id, s) {
      var r = unl0.apply(this, arguments); s = s || S();
      if (!r || !s || (OD.isSelfTest && !OD.testPace)) return r;
      var p = OD.PASTIME[id]; if (p && p.needsMap) return r;
      return (s.stats.earned || 0) > 0;
    };
    var pend0 = PT.pending;
    PT.pending = function (s) {
      var list = pend0.apply(this, arguments); s = s || S();
      if (!s || (OD.isSelfTest && !OD.testPace)) return list;
      var P = PT.get(s), today = Object.keys(P.seen || {}).some(function (k) { return P.seen[k] === s.day; });
      return today ? [] : list.slice(0, 1);
    };
  }
})(window.OD);
