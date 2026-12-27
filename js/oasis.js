/* Oasis Days — life in the oasis: the souq orders board, the restoration goals
 * (goal 1: clear the falaj) and Uncle Saeed's morning hints. All numbers are in data.js. */
(function (OD) {
  'use strict';
  var O = OD.ORDERS, R = Math.random;

  function rint(a, b) { return a + Math.floor(R() * (b - a + 1)); }
  function round5(n) { return Math.max(5, Math.round(n / 5) * 5); }
  function hasPalm(s) {
    return Object.keys(s.plots).some(function (k) { var c = s.plots[k].crop; return c && c.type === 'dates'; });
  }

  var Oasis = OD.Oasis = { flowAnim: null };

  /* ---------------- orders ---------------- */
  Oasis.makeOrder = function (s, who, crop, qty) {
    var size = O.sizes[who][crop];
    qty = qty || rint(size[0], size[1]);
    var days = OD.cropTotalDays(crop) + O.slackDays[who] + (qty > 6 ? 1 : 0);
    return {
      id: s.nextOrderId++, who: who, crop: crop, qty: qty, days: days,
      reward: round5(qty * OD.CROPS[crop].sellPrice * OD.PEOPLE[who].mult),
      rare: who === 'rashid' && R() < O.rareSeedChance,
      taken: false, due: 0, posted: s.day
    };
  };
  /* which crop a person asks for (dates only once you have a palm growing) */
  function pickCrop(s, who) {
    var list = Object.keys(O.sizes[who]).filter(function (c) {
      // v1.5: people only ask for crops that grow this season (or that you already have)
      return OD.CROPS[c] && (c !== 'dates' || hasPalm(s) || OD.Inv.owned(s, 'dates') > 0) &&
        (!OD.Season || OD.Season.inSeason(c) || OD.Inv.owned(s, c) > 0);
    });
    return list.length ? list[Math.floor(R() * list.length)] : null;
  }
  Oasis.initOrders = function (s) {
    s.orders = [Oasis.makeOrder(s, 'hessa', 'mint', 3), Oasis.makeOrder(s, 'saeed', 'tomato', 3)];
  };
  Oasis.rashidHere = function (s) {
    return !!s && s.orders.some(function (o) { return o.who === 'rashid'; });
  };
  function addOrder(s) {
    if (s.orders.length >= OD.CONFIG.maxOrders) return null;
    var who;
    var rChance = s.journey && s.journey.unlocked.falaj ? OD.FALAJ.rashidChance : O.rashidChance;   // he comes more often in the Falaj chapter
    if (s.day >= O.rashidFromDay && !Oasis.rashidHere(s) && R() < rChance) who = 'rashid';
    else {
      var nH = s.orders.filter(function (o) { return o.who === 'hessa'; }).length;
      var nS = s.orders.filter(function (o) { return o.who === 'saeed'; }).length;
      who = nH < nS ? 'hessa' : (nS < nH ? 'saeed' : (R() < 0.5 ? 'hessa' : 'saeed'));
    }
    var crop = pickCrop(s, who);
    if (!crop) return null;
    var o = Oasis.makeOrder(s, who, crop);
    s.orders.push(o);
    return o;
  };
  /* each morning: late orders go, stale ones are withdrawn, new ones arrive */
  Oasis.newDayOrders = function (s) {
    var news = [];
    s.orders = s.orders.filter(function (o) {
      if (o.taken && s.day > o.due) { news.push(['orderLate', { who: OD.PEOPLE[o.who].name }, 'warn']); return false; }
      if (!o.taken && s.day - o.posted >= O.openDays) return false;
      return true;
    });
    var open = s.orders.filter(function (o) { return !o.taken; }).length;
    var tries = open === 0 ? 2 : 1;
    for (var i = 0; i < tries; i++) {
      var o = addOrder(s);
      if (o) news.push(o.who === 'rashid' ? ['caravan', null, 'good'] : ['newOrder', { who: OD.PEOPLE[o.who].name }, 'good']);
    }
    return news;
  };
  Oasis.order = function (s, id) {
    for (var i = 0; i < s.orders.length; i++) if (s.orders[i].id === id) return s.orders[i];
    return null;
  };
  Oasis.take = function (s, id) {
    var o = Oasis.order(s, id);
    if (!o || o.taken) return null;
    o.taken = true; o.due = s.day + o.days;
    return pickLine(OD.PEOPLE[o.who].take);
  };
  /* orders are filled from what you carry: your bag and the saddlebags if the camel is with you */
  Oasis.canDeliver = function (s, o) { return o.taken && OD.Inv.carried(s, o.crop) >= o.qty; };
  Oasis.deliver = function (s, id) {
    var o = Oasis.order(s, id);
    if (!o || !Oasis.canDeliver(s, o)) return null;
    OD.Inv.takeCarried(s, o.crop, o.qty);
    s.coins += o.reward; s.stats.earned += o.reward; s.stats.orders = (s.stats.orders || 0) + 1;
    if (o.who === 'rashid') s.stats.rashidOrders = (s.stats.rashidOrders || 0) + 1;
    OD.Level.add(s, o.who === 'rashid' ? OD.XP.rashidOrder : OD.XP.order);
    s.orders = s.orders.filter(function (x) { return x.id !== id; });
    var line = pickLine(OD.PEOPLE[o.who].done);
    if (o.rare) {
      var rare = OD.CROP_ORDER.filter(function (c) { return OD.CROPS[c].rare; });
      if (rare.length) { s.seeds[rare[0]] += O.rareSeeds; line += ' ' + OD.PEOPLE.rashid.rare; }
    }
    return { line: line, reward: o.reward, order: o };
  };
  function pickLine(a) { return a[Math.floor(R() * a.length)]; }
  Oasis.pickLine = pickLine;

  /* ---------------- restoration goals ---------------- */
  Oasis.goal = function (id) { return OD.GOALS.filter(function (g) { return g.id === id; })[0]; };
  /* what still has to be brought for a goal: { coins: n, tomato: n, ... } */
  Oasis.remaining = function (s, id) {
    var g = Oasis.goal(id), given = s.restore.given[id] || {}, left = {};
    Object.keys(g.need || {}).forEach(function (k) { left[k] = Math.max(0, g.need[k] - (given[k] || 0)); });
    return left;
  };
  /* 0..1 — each requirement counts equally */
  Oasis.progress = function (s, id) {
    var g = Oasis.goal(id);
    if (s.restore.done[id]) return 1;
    if (!g.need) return 0;
    var keys = Object.keys(g.need), given = s.restore.given[id] || {}, sum = 0;
    keys.forEach(function (k) { sum += Math.min(1, (given[k] || 0) / g.need[k]); });
    return sum / keys.length;
  };
  /* give up to n of something ('coins' or a crop) to a goal; returns how many were given */
  Oasis.give = function (s, id, what, n) {
    var left = Oasis.remaining(s, id)[what] || 0;
    var have = what === 'coins' ? s.coins : OD.Inv.carried(s, what);
    var amount = Math.min(n, left, have);
    if (amount <= 0) return 0;
    if (what === 'coins') s.coins -= amount; else OD.Inv.takeCarried(s, what, amount);
    var given = s.restore.given[id] || (s.restore.given[id] = {});
    given[what] = (given[what] || 0) + amount;
    return amount;
  };
  Oasis.complete = function (s, id) {
    var left = Oasis.remaining(s, id);
    return Object.keys(left).every(function (k) { return left[k] <= 0; });
  };
  /* goal 1 finished: reward, then the water runs down the old channel tile by tile */
  Oasis.finishFalaj = function (s) {
    if (s.restore.done.falaj) return;
    s.restore.done.falaj = true;
    var rw = Oasis.goal('falaj').reward || {};
    Object.keys(rw).forEach(function (c) { if (s.seeds[c] !== undefined) s.seeds[c] += rw[c]; });
    Oasis.flowAnim = { t: 0, shown: 0, phase: 'cheer' };
    OD.Level.add(s, OD.XP.falajGoal);
  };
  /* After the celebration, a short scene shows the farm while the water runs down the old
   * channel tile by tile; then you are back where you were and Uncle Saeed thanks you. */
  Oasis.update = function (dt, game) {
    var fa = Oasis.flowAnim, farm = OD.Areas.farm;
    if (!fa) return;
    fa.t += dt;
    if (fa.phase === 'cheer') {
      if (fa.t > 1.6 && !OD.UI.fading) {
        fa.phase = 'going'; fa.back = game.state.area;
        OD.UI.fadeTravel(function () { OD.setArea('farm'); game.cutscene = true; game.particles = []; fa.phase = 'flow'; fa.t = 0; OD.UI.banner(farm.name); });
      }
      return;
    }
    if (fa.phase !== 'flow') return;
    var n = Math.min(farm.dry.length, Math.floor(fa.t / 0.28));
    while (fa.shown < n) {
      var d = farm.dry[fa.shown];
      game.burst({ x: d.x, y: d.y }, ['#9adcf0', '#ffffff', '#3a9cc2'], 10, -2);
      fa.shown++;
      farm.setFlow(fa.shown);
      if (fa.shown % 2 === 0) OD.Audio.play('water');
    }
    if (fa.shown >= farm.dry.length && fa.t > farm.dry.length * 0.28 + 1.2) {
      fa.phase = 'back';
      OD.UI.fadeTravel(function () {
        OD.setArea(fa.back); game.cutscene = false; game.particles = [];
        Oasis.flowAnim = null;
        OD.UI.openTalk('saeed', OD.PEOPLE.saeed.falajDone);
      });
    }
  };

  /* ---------------- Uncle Saeed's morning hint ---------------- */
  function listNeed(left) {
    var parts = [];
    Object.keys(left).forEach(function (k) {
      if (left[k] <= 0) return;
      parts.push(k === 'coins' ? left[k] + ' coins' : left[k] + ' ' + (left[k] === 1 ? OD.CROPS[k].name.toLowerCase() : OD.CROPS[k].plural));
    });
    if (parts.length <= 1) return parts.join('');
    return parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1];
  }
  Oasis.listNeed = listNeed;
  Oasis.morningHint = function (s) {
    var text;
    if (!s.restore.done.falaj) {
      var p = Oasis.progress(s, 'falaj'), need = listNeed(Oasis.remaining(s, 'falaj'));
      text = OD.t(p >= 0.7 ? 'hintFalajAlmost' : 'hintFalaj', { need: need });
    } else text = OD.t('hintNextGoal');
    var extra = Oasis.rashidHere(s) ? 'hintRashid' : ['hintOrders', 'hintGhaf', 'hintWaterDaily'][s.day % 3];
    var tier = OD.Camel.tierId(s.camel);
    if (tier === 'hungry' || tier === 'tired') extra = 'hintCamelHungry';
    return text + ' ' + OD.t(extra, { camel: s.camel.name });
  };
})(window.OD);
