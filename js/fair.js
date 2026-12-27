/* Oasis Days — v4.8 "The Season Fair": a goal for every season (numbers and texts: data-fair.js).
 *   SHOW CROP  every season has one (carrot, watermelon, date bunch, pumpkin). Each one you pick is measured;
 *              the best of the season is remembered. Rich soil grows bigger ones. The size comes from a fixed
 *              number sequence (the same harvest gives the same size), never from luck at the table.
 *   CAMEL      the beauty show: how happy she is, your hearts with her, her saddle, fed and petted today.
 *   THE FAIR   day 13 of the season, at the fair board in the Souq Village. Three neighbours enter each contest.
 *              Places 1 to 3: gold, silver, bronze ribbon; place 4: a green "took part" ribbon. Coins and XP by
 *              ribbon. No entry (you picked none): no ribbon for that contest, and nothing is lost.
 *   NOT THERE  the next morning Uncle Saeed has shown your things for you: the same ribbons and gifts, in the news
 *              and in his morning words.
 *   SAVE       s.fair (optional: an older farm loads with no ribbons and loses nothing). */
(function (OD) {
  'use strict';
  var Fair = OD.Fair = {}, Inv = OD.Inv;
  function G() { return OD.Game; }
  function cfg() { return OD.FAIR; }
  function int(v, lo, hi, d) { v = Math.floor(+v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }
  function r1(v) { return Math.round(v * 10) / 10; }
  var KINDS = ['carrot', 'watermelon', 'dates', 'pumpkin', 'camel'];

  Fair.fresh = function () { return { cur: { key: '', best: 0, n: 0 }, ribbons: {}, done: {}, last: null }; };
  Fair.get = function (s) { s = s || G().state; if (!s.fair) s.fair = Fair.fresh(); return s.fair; };
  Fair.easy = function () { return !!(OD.Kids && OD.Kids.on()); };      // Little Farmers mode (kids.js)

  /* ---------- the calendar ---------- */
  Fair.num = function (s) { return Math.floor(Math.max(0, (s.day || 1) - 1 + (s.calOffset || 0)) / OD.SEASON_DAYS); };      // the season's number since the start
  Fair.key = function (s) { return 'f' + Fair.num(s); };
  Fair.show = function (s) { return cfg().show[OD.Season.id(s)]; };
  Fair.isDay = function (s) { return OD.Season.of(s).day === cfg().day; };
  Fair.daysLeft = function (s) { return cfg().day - OD.Season.of(s).day; };      // 0 on the day, below 0 after it
  Fair.done = function (s) { return !!Fair.get(s).done[Fair.key(s)]; };

  /* ---------- your show crop: measured when it is picked ---------- */
  function cur(s) { var f = Fair.get(s), k = Fair.key(s); if (f.cur.key !== k) f.cur = { key: k, best: 0, n: 0 }; return f.cur; }
  Fair.best = function (s) { return cur(s).best; };
  Fair.soilHere = function (s) {
    try { var P = G().player, tg = P && P.target(); return OD.Soil && tg ? OD.Soil.level(s, s.area, tg.x, tg.y) : 1; } catch (e) { return 1; }
  };
  /* the size of the n-th one picked this season in soil of this level */
  Fair.size = function (s, n, lv) {
    var sh = Fair.show(s), R = cfg().roll, r = OD.Stand.rng(Fair.num(s) * 7919 + n * 104729)();
    return r1(sh.base * (R.lo + R.span * r) * (1 + R.soil * (lv - 1)));
  };
  Fair.grown = function (s, crop) {
    var sh = s && Fair.show(s);
    if (!sh || sh.crop !== crop) return 0;
    var c = cur(s); c.n++;
    var v = Fair.size(s, c.n, Fair.soilHere(s));
    if (v > c.best) c.best = v;
    return v;
  };
  var harvest0 = Inv.harvest;
  Inv.harvest = function (s, crop) {
    var r = harvest0.apply(this, arguments);
    try { Fair.grown(s, crop); } catch (e) { /* a fair must never stop a harvest */ }
    return r;
  };

  /* ---------- the camel beauty show: 0 to 100 points ---------- */
  Fair.camelScore = function (s) {
    var c = s.camel, K = cfg().camel;
    var v = (c.happiness || 0) * K.happy + (c.affection || 0) / OD.CONFIG.affectionMax * K.hearts + (c.saddle === 'gold' ? K.saddle.gold : K.saddle.other) +
      (c.fedDay === s.day ? K.fed : 0) + (c.petDay === s.day ? K.petted : 0);
    return Math.max(0, Math.min(100, Math.round(v)));
  };

  /* ---------- the neighbours' entries: the same all season ---------- */
  Fair.rivals = function (s, id) {
    var D = cfg(), rv = id === 'camel' ? D.camel.rivals : D.rivals, r = OD.Stand.rng(Fair.num(s) * 31337 + (id === 'camel' ? 17 : 5)), k = Fair.easy() ? rv.easy : 1, sh = Fair.show(s);
    return rv.who.map(function (who, i) {
      var x = rv.lo + rv.span * r();
      return { who: who, name: OD.PEOPLE[who].name + (id === 'camel' ? '\'s ' + rv.names[i] : ''), v: id === 'camel' ? Math.round(x * k) : r1(sh.base * x * k) };
    });
  };

  /* ---------- the judging ---------- */
  /* both contests as they stand now: [{ id, kind, title, unit, mine, rank (0 = first; -1 = no entry), rows: [{ name, v, me }] }] */
  Fair.results = function (s) {
    var sh = Fair.show(s);
    return [{ id: 'show', kind: sh.crop, title: sh.title, unit: sh.unit, mine: Fair.best(s) }, { id: 'camel', kind: 'camel', title: cfg().camel.title, unit: 'points', mine: Fair.camelScore(s) }].map(function (c) {
      var rows = Fair.rivals(s, c.id).map(function (q) { return { name: q.name, v: q.v, me: false }; });
      if (c.mine > 0) rows.push({ name: c.id === 'camel' ? s.camel.name : 'You', v: c.mine, me: true });
      rows.sort(function (a, b) { return b.v - a.v || (a.me ? -1 : b.me ? 1 : 0); });      // a tie goes to you
      c.rows = rows; c.rank = c.mine > 0 ? rows.map(function (q) { return q.me; }).indexOf(true) : -1;
      return c;
    });
  };
  /* what the last judging gave, in words: "silver ribbon for your carrot, green ribbon for Mezyona" */
  Fair.lastList = function (s) {
    var f = Fair.get(s), sh = f.last ? cfg().show[OD.SEASONS[+f.last.key.slice(1) % 4].id] : null;
    return !f.last ? [] : f.last.res.filter(function (q) { return q.rank >= 0; }).map(function (q) { return Fair.ribbon(q.rank).name.toLowerCase() + ' for ' + (q.id === 'camel' ? s.camel.name : 'your ' + sh.word); });
  };
  Fair.ribbon = function (rank) { return rank >= 0 ? cfg().ribbons[Math.min(rank, cfg().ribbons.length - 1)] : null; };
  Fair.count = function (s, kind, ribbonId) { var r = Fair.get(s).ribbons[kind]; return (r && r[ribbonId]) || 0; };
  Fair.total = function (s) { var n = 0; KINDS.forEach(function (k) { cfg().ribbons.forEach(function (rb) { n += Fair.count(s, k, rb.id); }); }); return n; };
  /* hand out the ribbons and gifts of this season's fair, once. quiet = worked out the next morning (no toast).
   * Returns { list, coins } or null (already judged). */
  Fair.judge = function (s, quiet) {
    var f = Fair.get(s), key = Fair.key(s);
    if (f.done[key]) return null;
    var coins = 0, xp = 0, res = [];
    Fair.results(s).forEach(function (c) {
      var rb = Fair.ribbon(c.rank);
      res.push({ id: c.id, v: c.mine, rank: c.rank });
      if (!rb) return;
      if (!f.ribbons[c.kind]) f.ribbons[c.kind] = {};
      f.ribbons[c.kind][rb.id] = Fair.count(s, c.kind, rb.id) + 1;
      coins += rb.coins; xp += rb.xp;
      if (c.id === 'show' && rb.id === 'gold' && !OD.CROPS[c.kind].tree) s.seeds[c.kind] = (s.seeds[c.kind] || 0) + cfg().goldSeeds;
    });
    f.done[key] = true; f.last = { key: key, res: res, auto: !!quiet };
    var list = Fair.lastList(s);
    s.coins += coins; G().stat('earned', coins); G().stat('fairs'); if (OD.Level) OD.Level.add(s, xp);
    if (!quiet) { OD.UI.toast('fairWon', { list: list.join(', '), p: coins }, 'good'); OD.Audio.play('celebrate'); OD.UI.refreshHotbar(); }
    if (OD.Save && !quiet) OD.Save.request('fair');
    return { list: list, coins: coins };
  };

  /* ---------- a new morning: a fair you did not go to ---------- */
  Fair.morning = function (s) {
    if (OD.Season.of(s).day !== cfg().day + 1 || Fair.done(s)) return [];
    var c = s.camel, fed = c.fedDay, pet = c.petDay;
    if (fed === s.day - 1) c.fedDay = s.day; if (pet === s.day - 1) c.petDay = s.day;      // yesterday's feeding and petting count (her happiness is this morning's)
    var out = Fair.judge(s, true);
    c.fedDay = fed; c.petDay = pet;
    return out ? [['fairNews', { list: out.list.join(', '), p: out.coins }, 'good']] : [];
  };

  /* ---------- saves: every value is checked, so an edited save cannot give coins ---------- */
  Fair.read = function (d) {
    var f = Fair.fresh(), D = cfg();
    if (!d || typeof d !== 'object') return f;
    function key(k) { return typeof k === 'string' && /^f\d{1,15}$/.test(k); }
    function top(k) { var sh = D.show[OD.SEASONS[+k.slice(1) % 4].id]; return sh.base * (D.roll.lo + D.roll.span) * (1 + D.roll.soil * 2); }      // the biggest one that season can grow
    if (d.cur && typeof d.cur === 'object' && key(d.cur.key)) {
      var b = +d.cur.best; f.cur = { key: d.cur.key, best: isFinite(b) ? r1(Math.max(0, Math.min(top(d.cur.key), b))) : 0, n: int(d.cur.n, 0, 999999, 0) };
    }
    if (d.ribbons && typeof d.ribbons === 'object') KINDS.forEach(function (k) {
      var src = Object.prototype.hasOwnProperty.call(d.ribbons, k) ? d.ribbons[k] : null; if (!src || typeof src !== 'object') return;
      D.ribbons.forEach(function (rb) { var n = int(src[rb.id], 0, 9999, 0); if (n) { if (!f.ribbons[k]) f.ribbons[k] = {}; f.ribbons[k][rb.id] = n; } });
    });
    if (d.done && typeof d.done === 'object') Object.keys(d.done).slice(0, 2000).forEach(function (k) { if (key(k) && d.done[k] === true) f.done[k] = true; });
    if (d.last && typeof d.last === 'object' && key(d.last.key) && Array.isArray(d.last.res)) {
      f.last = { key: d.last.key, res: [], auto: d.last.auto === true };
      ['show', 'camel'].forEach(function (id) {
        var q = d.last.res.filter(function (x) { return x && x.id === id; })[0]; if (!q) return;
        var v = +q.v; f.last.res.push({ id: id, v: isFinite(v) ? r1(Math.max(0, Math.min(100, v))) : 0, rank: int(q.rank, -1, 3, -1) });
      });
    }
    return f;
  };

  /* ---------- the board in the village: a spot you walk around (not a map letter) ---------- */
  Fair.at = function (areaId, x, y) { var q = cfg().spot; return areaId === q.area && x === q.x && y === q.y; };
  (function () {
    var a = OD.Areas[cfg().spot.area], solid0 = a.solid;
    a.solid = function (x, y) {
      if (Fair.at(a.id, x, y) && OD.Game && OD.Game.state && OD.Game.mode === 'play') {
        var P = OD.Game.player, t = P && OD.Game.state.area === a.id ? P.tile() : null;
        if (!t || t.x !== x || t.y !== y) return true;      // an older farm saved with the farmer on this tile: he can walk off it
      }
      return solid0(x, y);
    };
  })();
  /* a lost goat, a pickup or the camel on the tile (an older farm) come first */
  function free(s, tg) {
    var c = s.camel, camelHere = c.area === s.area && Math.floor(c.x / OD.TILE) === tg.x && Math.floor(c.y / OD.TILE) === tg.y;
    return Fair.at(s.area, tg.x, tg.y) && !G().pickupAt(tg.x, tg.y) && !camelHere && !OD.World.goatAt(s, s.area, tg.x, tg.y);
  }
  Fair.hint = function (tg) { return free(G().state, tg) ? 'hintFair' : null; };
  Fair.use = function (tg) { return free(G().state, tg) ? Fair.open() : null; };
  Fair.open = function () { return OD.FairUI ? OD.FairUI.open() : null; };

  /* ---------- words: the tracker row and Uncle Saeed, on the last days before the fair ---------- */
  Fair.mineText = function (s) { var sh = Fair.show(s), b = Fair.best(s); return b ? 'your ' + sh.best + ': ' + b + ' ' + sh.unit : 'pick a ' + sh.word + ' to enter'; };
  Fair.trackerRow = function (s) {
    var left = Fair.daysLeft(s); if (left < 0 || left > cfg().day - cfg().announce || Fair.done(s)) return '';      // the last days before it only
    return '<div class="tr-row fest-row"><span class="tr-text">🎀 Season Fair ' + (left ? 'in ' + left + ' day' + (left === 1 ? '' : 's') : 'today!') + ' — ' + OD.esc(Fair.mineText(s)) + '</span></div>';
  };
  var hint0 = OD.Oasis.morningHint;
  OD.Oasis.morningHint = function (s) {
    var left = s ? Fair.daysLeft(s) : -1, rest = hint0(s), f = s && Fair.get(s);
    if (s && left === -1 && f.last && f.last.auto && f.last.key === Fair.key(s) && Fair.lastList(s).length) return OD.t('fairSaeed', { list: Fair.lastList(s).join(', ') }) + ' ' + rest;      // a fair you did not go to
    if (!s || left < 0 || left > cfg().day - cfg().announce || Fair.done(s)) return rest;
    return (left ? 'The Season Fair is in ' + left + ' day' + (left === 1 ? '' : 's') + ', at the fair board in the Souq Village' : 'Today is the Season Fair! Go to the fair board in the Souq Village') +
      ' (' + Fair.mineText(s) + '; feed and pet ' + s.camel.name + ' for the beauty show). ' + rest;
  };
})(window.OD);
