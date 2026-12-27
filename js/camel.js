/* Oasis Days — Mezyona, the player's she-camel (the name can be changed).
 *
 * Her needs (0..100): hunger (100 = full), hydration (100 = drank well), happiness,
 * plus affection hearts (0..5). Together they give her condition, which changes her
 * riding speed and saddlebag size gradually — she never refuses to work.
 * All numbers are in data.js (OD.CONFIG.camel... and camelTiers). */
(function (OD) {
  'use strict';
  var C = OD.CONFIG, TS = OD.TILE;

  var Camel = OD.Camel = {};
  function pickR(r) { return r[0] + Math.random() * (r[1] - r[0]); }

  Camel.defaults = function () {
    var home = OD.Areas.farm.camelHome, st = C.camelStart;
    return {
      name: C.camelName, hunger: st.hunger, hydration: st.hydration, happiness: st.happiness, affection: st.affection,
      area: 'farm', x: home.x * TS + 8, y: home.y * TS + 13, facing: 'left', riding: false,
      bags: {}, fedDay: 0, petDay: 0, lastPetDay: 0, manure: 0, saddle: 'sadu', coming: null
    };
  };

  /* her condition, best first (see camelTiers in data.js) */
  Camel.tierId = function (c) {
    if (c.hunger < 20 || c.hydration < 20) return 'tired';
    if (c.hunger < 50 || c.hydration < 50) return 'hungry';
    if (c.happiness >= 85 && c.affection >= 3) return 'veryHappy';
    if (c.happiness >= 60) return 'happy';
    return 'normal';
  };
  Camel.tier = function (c) {
    var id = Camel.tierId(c);
    return C.camelTiers.filter(function (t) { return t.id === id; })[0];
  };
  Camel.homeSpot = function () { var h = OD.Areas.farm.camelHome; return { x: h.x * TS + 8, y: h.y * TS + 13 }; };
  Camel.inShelter = function (s) {
    var c = s.camel, h = Camel.homeSpot();
    return !c.riding && c.area === 'farm' && Math.abs(c.x - h.x) <= 20 && Math.abs(c.y - h.y) <= 20;
  };
  Camel.placeName = function (c) { return OD.PLACES[c.area].name; };

  /* feeding: one alfalfa from the bag, the saddlebags, or the storehouse when you are on the farm */
  Camel.feedSource = function (s) {
    if (s.bag.alfalfa > 0) return s.bag;
    if (OD.Inv.camelHere(s) && s.camel.bags.alfalfa > 0) return s.camel.bags;
    if (s.area === 'farm' && s.store.alfalfa > 0) return s.store;
    return null;
  };
  Camel.alfalfaHave = function (s) {
    return (s.bag.alfalfa || 0) + (OD.Inv.camelHere(s) ? (s.camel.bags.alfalfa || 0) : 0) + (s.area === 'farm' ? (s.store.alfalfa || 0) : 0);
  };
  Camel.feed = function (s) {
    var c = s.camel;
    if (c.fedDay === s.day) return 'already';
    var src = Camel.feedSource(s);
    if (!src) return 'none';
    OD.Inv.take(src, 'alfalfa', 1);
    c.fedDay = s.day; c.hunger = 100;
    Camel.eatUntil = (OD.Game.time || 0) + 2.5;          // v1.6: she eats (animation)
    return 'fed';
  };
  Camel.pet = function (s) {
    var c = s.camel;
    if (c.petDay === s.day) return 'already';
    c.petDay = s.day; c.lastPetDay = s.day;
    if (s.stats) s.stats.petDays = (s.stats.petDays || 0) + 1;
    c.affection = Math.min(C.affectionMax, c.affection + 1);
    c.happiness = Math.min(100, c.happiness + 3);
    Camel.hopUntil = (OD.Game.time || 0) + 0.6;          // v1.6: a happy hop (animation)
    return 'petted';
  };
  /* water the trough with the can (returns how much was poured) */
  Camel.fillTrough = function (s) {
    var room = C.troughCapacity - s.trough, n = Math.min(room, s.water);
    if (n <= 0) return 0;
    s.trough += n; s.water -= n;
    return n;
  };

  /* overnight: she digests, drinks from the trough, her mood follows; she walks home */
  Camel.night = function (s) {
    var c = s.camel, M = C.camelMood, fed = c.fedDay === s.day;
    c.hunger = fed ? 70 : Math.max(0, c.hunger - C.camelHungerLoss);
    var drank = s.trough >= C.camelDrink;
    if (drank) { s.trough -= C.camelDrink; c.hydration = 100; }
    else { c.hydration = Math.max(0, Math.min(100, c.hydration - C.camelThirstLoss + s.trough * 10)); s.trough = 0; }
    var mood = (fed ? M.fed : M.hungry) + (drank ? M.drank : M.thirsty) + (c.petDay === s.day ? M.petted : 0);
    // mission "feed and water her 3 days in a row"
    if (s.stats) {
      s.stats.camelStreakNow = fed && drank ? (s.stats.camelStreakNow || 0) + 1 : 0;
      s.stats.camelStreakBest = Math.max(s.stats.camelStreakBest || 0, s.stats.camelStreakNow);
    }
    c.happiness = Math.max(0, Math.min(100, c.happiness + mood));
    if (s.day - c.lastPetDay >= 2 && c.affection > 0) { c.affection -= 1; c.lastPetDay = s.day; }
    var h = Camel.homeSpot();
    var away = c.area !== 'farm' || c.riding;
    c.area = 'farm'; c.x = h.x; c.y = h.y; c.riding = false; c.coming = null; c.facing = 'left';
    return { fed: fed, drank: drank, away: away };
  };
  /* each morning she leaves manure in her shelter */
  Camel.morning = function (s) {
    var t = Camel.tierId(s.camel);
    var n = (t === 'hungry' || t === 'tired') ? 1 : C.manurePerPile;
    s.camel.manure = Math.min(6, s.camel.manure + n);
  };

  /* the shortest way between two places: how many roads, and the side of the first one */
  Camel.way = function (from, to) {
    var seen = {}, todo = [{ id: from, hops: 0, side: '' }]; seen[from] = 1;
    while (todo.length) {
      var q = todo.shift(); if (q.id === to) return q;
      var ex = OD.Areas[q.id].exits;
      Object.keys(ex).forEach(function (k) { var n = ex[k].to; if (n && OD.Areas[n] && !seen[n]) { seen[n] = 1; todo.push({ id: n, hops: q.hops + 1, side: q.side || k }); } });
    }
    return { hops: 1, side: '' };
  };
  /* whistle: she walks over from wherever she is */
  Camel.whistle = function (s) {
    var c = s.camel;
    if (c.riding) return 'here';
    var hops = Camel.way(s.area, c.area).hops;
    if (hops === 0) { c.coming = { walk: true }; return 'coming'; }
    c.coming = { eta: s.minute + hops * C.camelWhistleMinutes, from: c.area };
    return 'coming';
  };

  /* ---------------- the camel in the world ---------------- */
  function CamelEntity(game) { this.kind = 'camel'; this.game = game; this.walkT = 0; this.moving = false; this.stuck = 0; }
  CamelEntity.prototype = {
    get x() { return this.game.state.camel.x; },
    get y() { return this.game.state.camel.y; },
    update: function (dt, game) {
      var s = game.state, c = s.camel, p = game.player;
      this.moving = false;
      if (c.riding) { c.x = p.x; c.y = p.y; c.area = s.area; this.wasRidden = true; return; }
      // arriving after a whistle from another place
      if (c.coming && c.coming.eta !== undefined && s.minute >= c.coming.eta) {
        var ex = OD.Areas[s.area].exits;
        var side = Camel.way(s.area, c.coming.from).side;
        if (!ex[side]) side = ex.west ? 'west' : (ex.east ? 'east' : Object.keys(ex)[0]);
        // v1.9.7: the Falaj valley has only a south exit (it froze the game); the farm is 32 wide, not 20
        var e = ex[side], A = OD.Areas[s.area];
        c.area = s.area;
        if (side === 'west' || side === 'east') { c.x = (side === 'west' ? 1 : A.w - 2) * TS + 8; c.y = e.y * TS + 13; }
        else { c.x = e.x * TS + 8; c.y = (side === 'north' ? 1 : A.h - 2) * TS + 13; }
        c.coming = { walk: true };
        OD.UI.toast('camelArrived', { camel: c.name }, 'good');
        OD.Audio.play('camel');
      }
      if (c.area !== s.area) return;
      if (c.coming && c.coming.walk) this.routine = null;
      else if (c.area === 'farm' && OD.FAUNA) this.daily(dt, game);
      if (c.coming && c.coming.walk) {
        var dx = p.x - c.x, dy = p.y - c.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 22) { c.coming = null; return; }
        var sp = 3 * TS * dt, box = { hw: 5, top: 3, bottom: 1 };
        var before = c.x + c.y;
        OD.Entity.moveWithCollision(c, dx / d * sp, dy / d * sp, box);
        // v1.6: with the new sprites she also faces up and down
        if (OD.Sprites && OD.Sprites.ready && Math.abs(dy) > Math.abs(dx) * 1.3) c.facing = dy < 0 ? 'up' : 'down';
        else if (Math.abs(dx) > 1) c.facing = dx < 0 ? 'left' : 'right';
        this.moving = true; this.walkT += dt;
        this.stuck = Math.abs(c.x + c.y - before) < 0.01 ? this.stuck + dt : 0;
        if (this.stuck > 1.5) {           // v1.9.7: hop next to the farmer only onto a free spot (never into a wall)
          var spots = [[18, 0], [-18, 0], [0, 18], [0, -16], [18, 16], [-18, 16], [18, -16], [-18, -16]];
          for (var k = 0; k < spots.length; k++) { var nx = p.x + spots[k][0], ny = p.y + spots[k][1]; if (!OD.Entity.blocked(nx, ny, box)) { c.x = nx; c.y = ny; break; } }
          c.coming = null; this.stuck = 0;
        }
      }
    },
    /* v1.8.1: her own day on the farm (numbers: OD.FAUNA.camel). She sits and chews most of the
     * time; now and then she stands up, walks to the feeder and eats, drinks at the water trough,
     * looks around, and sits down again by her shelter. Hungry or thirsty: she gets up more often
     * and grunts. After a whistle or a ride she stays with you a while, then walks home.
     * Only looks: she never eats the feed or drinks the trough water (those are counted at night). */
    daily: function (dt, game) {
      var s = game.state, c = s.camel, K = OD.FAUNA.camel, gt = game.time, p = game.player, R = this.routine;
      var home = Camel.homeSpot(), spot = function (q) { return { x: q[0] * TS + 8, y: q[1] * TS + 13 }; };
      var hungry = c.hunger < K.hungryBelow || c.hydration < K.hungryBelow, h = s.minute / 60, night = h >= 21 || h < 6;
      var near = p && Math.hypot(p.x - c.x, p.y - c.y) < K.waitNear;
      var me = this;
      // v3.0: the midday heat -> she rests in the shade of the palm; a sandstorm or heavy rain -> she stays by her shelter
      var H = K.shade, shade = spot(H.spot), harsh = OD.Fauna.harsh(), heat = !hungry && OD.Fauna.heat(s) && !OD.Areas.farm.solid(H.spot[0], H.spot[1]);
      var inShade = Math.abs(c.x - shade.x) < 3 && Math.abs(c.y - shade.y) < 3;
      function go(step, dur) { me.routine = R = { step: step, since: gt, until: gt + (dur || 0), day: s.day, route: R && R.route, to: R && R.to, then: R && R.then, k: 0 }; }
      function walkTo(q, then) {
        var a = { x: Math.floor(c.x / TS), y: Math.floor((c.y - 5) / TS) }, b = { x: Math.floor(q.x / TS), y: Math.floor((q.y - 5) / TS) };
        var way = OD.Fauna ? OD.Fauna.path(OD.Areas.farm, a.x, a.y, b.x, b.y) : null;
        go('walk'); R.route = (way || []).map(function (w) { return { x: w[0] * TS + 8, y: w[1] * TS + 13 }; });
        if (R.route.length) R.route[R.route.length - 1] = q; else R.route = [q];
        R.then = then;
      }
      // a new day (or just loaded): she rests by her shelter first
      if (!R || R.day !== s.day) {
        var atHome = Math.abs(c.x - home.x) < 3 && Math.abs(c.y - home.y) < 3;
        go(atHome ? 'sit' : 'idle', atHome ? K.firstSit : K.afterCall);
        if (atHome) c.facing = 'left';
        else if (inShade && heat) go('sit', 3);                     // loaded while she was resting in the shade
      }
      if (this.wasRidden) { this.wasRidden = false; go('idle', K.afterCall); }
      if (R.step !== 'walk' && R.step !== 'sit' && R.step !== 'idle') R.k = Math.min(1, (gt - R.since) / Math.max(0.01, R.until - R.since));
      switch (R.step) {
        case 'sit':
          if (heat && !inShade && !near) { go('standup', 0.6); R.toShade = true; break; }
          if (gt < R.until) break;
          if (inShade && !heat && !near) { go('standup', 0.6); R.homeAfter = true; break; }
          if (night || near || harsh || (inShade && heat)) { R.until = gt + 3; break; }
          if (hungry && Math.random() < K.grunt) OD.Audio.play('camel');
          go('standup', 0.6); break;
        case 'standup': if (gt >= R.until) { if (R.toShade) walkTo(shade, 'shade'); else if (R.homeAfter) walkTo(home, 'drink'); else walkTo(spot(K.feedSpot), 'eat'); } break;
        case 'eat': c.facing = 'right'; if (gt >= R.until) { if (Math.random() < 0.5) OD.Audio.play('chew'); walkTo(spot(K.drinkSpot), 'drink'); } break;
        case 'drink': c.facing = 'left'; if (gt >= R.until) go('look', K.look); break;
        case 'look':
          c.facing = R.k < 0.33 ? 'down' : (R.k < 0.66 ? 'right' : 'left');
          if (gt >= R.until) { c.facing = 'left'; go('sitdown', 0.6); }
          break;
        case 'sitdown': c.facing = 'left'; if (gt >= R.until) go('sit', hungry ? pickR(K.sitHungry) : pickR(K.sit)); break;
        case 'idle':
          // after a ride or a whistle: she waits with you (and sits down after a few seconds), then walks home
          if (gt < R.until || near) break;
          if (gt - R.since > 6.6) { go('standup', 0.6); R.then = 'home'; R.homeAfter = true; }
          else walkTo(home, 'drink');
          break;
        case 'walk':
          var wp = R.route[0];
          if (!wp && R.then === 'shade') { go('sitdown', 0.6); break; }
          if (!wp) { go(R.then === 'eat' ? 'eat' : 'drink', R.then === 'eat' ? K.eat : K.drink); break; }
          var dx = wp.x - c.x, dy = wp.y - c.y, d = Math.hypot(dx, dy), sp = K.speed * TS * dt;
          if (d <= sp) { c.x = wp.x; c.y = wp.y; R.route.shift(); }
          else { c.x += dx / d * sp; c.y += dy / d * sp; }
          if (Math.abs(dy) > Math.abs(dx) * 1.3) c.facing = dy < 0 ? 'up' : 'down'; else if (Math.abs(dx) > 0.5) c.facing = dx < 0 ? 'left' : 'right';
          this.moving = true; this.walkT += dt;
          break;
      }
    },
    draw: function (ctx, t, game) {
      var c = game.state.camel;
      if (c.riding || c.area !== game.state.area) return;
      var frame = this.moving ? Math.floor(this.walkT * 8) % 4 : 0;
      // v1.8.1: her own day decides how she looks (sitting, sitting down, standing up, eating, drinking)
      var R = this.routine;
      if (R && !this.moving && R.step !== 'idle' && R.step !== 'look' && R.step !== 'walk') {
        this.idleFrom = undefined; this.lastIdle = 0; this.wasMoving = true;
        OD.Art.camel(ctx, c.x, c.y, c.facing, 0, { blanket: Camel.blanket(c), bags: OD.Inv.total(c.bags) > 0, t: t,
          act: R.step === 'drink' ? 'eat' : R.step, actK: R.k || 0 });
        this.drawNeeds(ctx, t, c);
        return;
      }
      if (R && R.step === 'look') { this.idleFrom = t; }
      // resting: after a while she sits down and chews (v1.3 art)
      var nowT = t, idle = this.moving ? 0 : (this.idleFrom === undefined || this.wasMoving ? (this.idleFrom = nowT, 0) : nowT - this.idleFrom);
      // v1.6: when she starts walking after sitting, she first stands up (0.6 s)
      if (this.moving && this.lastIdle > 6) this.standUntil = nowT + 0.6;
      this.lastIdle = idle;
      this.wasMoving = this.moving;
      OD.Art.camel(ctx, c.x, c.y, c.facing, frame,
        { blanket: Camel.blanket(c), bags: OD.Inv.total(c.bags) > 0, moving: this.moving && !(this.standUntil > nowT), idle: idle, t: t, standT: this.standUntil > nowT ? this.standUntil - nowT : 0 });
      this.drawNeeds(ctx, t, c);
    },
    drawNeeds: function (ctx, t, c) {
      if (Camel.tierId(c) === 'hungry' || Camel.tierId(c) === 'tired') {
        var iy = OD.Sprites && OD.Sprites.ready ? 44 : 32;
        if (Math.sin(t * 3) > 0) { OD.Art.rect(ctx, Math.round(c.x) - 2, Math.round(c.y) - iy, 5, 4, '#ffffff'); OD.Art.rect(ctx, Math.round(c.x) - 1, Math.round(c.y) - iy + 1, 3, 2, '#9ccf5a'); }
      }
    }
  };
  Camel.blanket = function (c) { return c.saddle === 'gold' ? '#d9a441' : '#a8322a'; };
  Camel.Entity = CamelEntity;
})(window.OD);
