/* Oasis Days — v3.0 "Real Life", part 1: the people of the oasis decide small things for themselves.
 * Inside a working block of their day (work / field / play) each neighbour may step away for a short
 * errand, picked by utility scores from simple needs:
 *   DRINK  thirst grows with the hours worked and the heat of the day -> walk to the well
 *   REST   tiredness in the midday heat -> sit in the shade of a palm
 *   SHOP   a morning look at the souq stalls (village only)
 *   RAIN   light rain is a gift in the desert -> step out into it and look up
 * Each person has a character (Obaid at the hot forge gets thirsty sooner, Khalid loves the rain,
 * shopkeepers rarely leave the stall). Choices are worked out from the day, the hour and the
 * weather alone (a fixed hash, no randomness), so nothing new is saved and old saves load as before.
 * Errands only happen in the same place as the work, last ERRAND_MIN game minutes of an hour,
 * never in the first hour of a block, never in a sandstorm, and never at the majlis or at home. */
(function (OD) {
  'use strict';
  var World = OD.World, TS = OD.TILE;
  var R = OD.RealLife = { ERRAND_MIN: 22, last: {}, pending: [] };

  /* how much each weather makes people thirsty and tired (1 = a normal sunny day) */
  R.HEAT = { hot: 1.6, drought: 1.5, sunny: 1.0, partly: 0.85, windy: 0.8, overcast: 0.55, fog: 0.45, lightRain: 0.25, heavyRain: 0.15, sandstorm: 1 };
  /* character: multipliers on each errand (missing = 1); never = 0 */
  R.TRAITS = {
    obaid: { drink: 1.4, rest: 1.1, shop: 0.6 },
    saeed: { drink: 1.1, shop: 0.8 },
    hessa: { drink: 0.7, rest: 0.6, shop: 0.3, rain: 0.8 },
    ummkhalid: { drink: 0.8, rest: 0.8, shop: 1.3 },
    juma: { drink: 1.1, rest: 1.2 },
    moza: { drink: 1.0, rest: 0.9 },
    khalfan: { drink: 0.6, rest: 1.0 },          // he works by the water already
    khalid: { drink: 0.9, rest: 0.4, shop: 0.7, rain: 1.6 }
  };
  R.WHO = Object.keys(R.TRAITS);                 // Rashid, the merchant and Shamsa keep to their places
  R.LINES = {
    drink: ['Hot one today. Water first!', 'A cup from the well...', 'Thirsty work!'],
    rest: ['A little shade, then back to work.', 'Too hot to hurry.', 'Just a short rest.'],
    shop: ['Let me see what the souq has today.', 'Anything new at the stalls?'],
    rain: ['Rain! Feel it!', 'Alhamdulillah, rain!', 'Smell that? Rain on the sand.']
  };

  function hash(a, b, c) {                       // 0..1, fixed for the same inputs
    var h = 2166136261, str = a + '|' + b + '|' + c;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 10007) / 10007;
  }
  R.hash = hash;

  /* the working block (start and end hour) that holds this hour, from the schedule */
  R.block = function (id, hour) {
    var list = OD.SCHEDULES[id];
    if (!list) return null;
    for (var i = 0; i < list.length; i++) {
      var end = i + 1 < list.length ? list[i + 1][0] : 24;
      if (hour >= list[i][0] && hour < end) return { start: list[i][0], end: end, act: list[i][4], area: list[i][1] };
    }
    return null;
  };

  /* places for errands in an area (worked out once from the map) */
  var spotCache = {};
  R.spots = function (areaId) {
    if (spotCache[areaId]) return spotCache[areaId];
    var A = OD.Areas[areaId], T = OD.MapT, out = { drink: [], rest: [], shop: [], rain: [] };
    if (!A) return out;
    function free(x, y) { return A.inside(x, y) && !A.solid(x, y) && x > 0 && y > 0 && x < A.w - 1 && y < A.h - 1 && (!A.reachable || A.reachable(x, y)); }   // review: cut-off tiles never
    function add(list, x, y) { if (free(x, y) && !list.some(function (q) { return q.x === x && q.y === y; })) list.push({ x: x, y: y }); }
    for (var y = 0; y < A.h; y++) for (var x = 0; x < A.w; x++) {
      var t = A.get(x, y);
      if (t === T.WELL) { add(out.drink, x, y + 1); add(out.drink, x - 1, y); add(out.drink, x + 1, y); }
      if (t === T.PALM) { add(out.rest, x, y + 1); }
      if (t === T.STALL && !A.solid(x, y + 1) && A.get(x, y + 1) !== T.STALL) add(out.shop, x, y + 1);
    }
    // the rain: open sand in the middle of the place
    for (var k = 0; k < 6; k++) { var rx = Math.floor(A.w / 2) - 3 + k, ry = Math.floor(A.h / 2), rt = A.get(rx, ry); if (rt === T.SAND || rt === T.GRASS) add(out.rain, rx, ry); }   // never on a field
    if (areaId !== 'village') out.shop = [];
    return (spotCache[areaId] = out);
  };

  /* the needs and the scores for one person at one hour: { best, scores } */
  R.choose = function (s, id, hour, area, level) {
    var b = R.block(id, hour), tr = R.TRAITS[id];
    if (!b || !tr) return null;
    var weather = s.weather && OD.Game && OD.Game.mode === 'play' ? s.weather : OD.Weather.today(), heat = R.HEAT[weather] || 1;
    var worked = hour - b.start, midday = hour >= 11 && hour < 16 ? 1 : 0.45;
    var sp = R.spots(area);
    var scores = {
      work: 1,
      drink: sp.drink.length ? Math.min(1.2, worked * 0.2 * heat) * 1.25 * (tr.drink == null ? 1 : tr.drink) : 0,
      rest: sp.rest.length ? Math.min(1, worked / 5) * midday * heat * 1.15 * (tr.rest == null ? 1 : tr.rest) : 0,
      shop: sp.shop.length && hour < 12 ? 0.55 * (tr.shop == null ? 1 : tr.shop) : 0,
      rain: weather === 'lightRain' ? 0.85 * (tr.rain == null ? 1 : tr.rain) : 0,
      visit: (level || 0) < 2 && R.visitSpot(s, id, hour, area, level || 0) ? (0.62 + (R.HEARTS[id] || 0)) * (tr.visit == null ? 1 : tr.visit) * (heat > 1.3 ? 0.6 : 1) : 0
    };
    var slot = Math.floor(hour), best = 'work', top = -1;
    Object.keys(scores).forEach(function (k) {
      if (!scores[k]) return;           // (one way per pair each hour, see visitSpot)
      var v = scores[k] + hash(id + k, s.day, slot) * 0.55;      // a little personal mood each hour
      if (v > top) { top = v; best = k; }
    });
    return { best: best, scores: scores };
  };

  /* v3.0 part 2: neighbours visit a friend at work for a chat (pairs below). The friend keeps working; the
   * visitor stands next to them, they face each other and swap two lines when the farmer is near. */
  R.PAIRS = { saeed: 'obaid', obaid: 'saeed', hessa: 'ummkhalid', ummkhalid: 'hessa', juma: 'moza', moza: 'juma', khalid: 'ummkhalid' };
  R.HEARTS = {};                                 // (kept for later parts: friendship between neighbours)
  R.CHATS = [
    ['Did you see the clouds this morning?', 'Maybe rain by Friday, inshallah.'],
    ['The dates look good this year.', 'If the falaj keeps running, yes!'],
    ['How is your mother?', 'Alhamdulillah, better every day.'],
    ['Tea at the majlis tonight?', 'Of course. Bring the luqaimat!'],
    ['The new farmer works hard.', 'Yes, the oasis is waking up again.'],
    ['Hot today, eh?', 'Hotter tomorrow, they say.'],
    ['Any news from the caravan?', 'Rashid says spices are dear this season.']
  ];
  /* where the visitor would stand: next to the friend's work spot, if the friend is really working there now */
  R.visitSpot = function (s, id, hour, area, level) {
    var f = R.PAIRS[id], slot = Math.floor(hour);
    if (!f || (World.present && !World.present(s, f))) return null;
    if (R.PAIRS[f] === id && hash(id + '>', s.day, slot) > hash(f + '>', s.day, slot)) return null;   // review: never both ways at once
    var fb = entry0.call(World, s, f, hour);
    if (!fb || fb.area !== area || (fb.act !== 'work' && fb.act !== 'field' && fb.act !== 'play')) return null;
    if (f === 'saeed' && fb.act === 'work') return null;            // review: Saeed works inside his house
    if (R.errand(s, f, hour, fb, (level || 0) + 1)) return null;            // the friend is away on an errand
    var A = OD.Areas[area], fx = Math.round(fb.x), fy = Math.round(fb.y);
    var tries = [[1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1]];
    var k0 = R.WHO.indexOf(id);                                   // review: two visitors start on different sides
    for (var j = 0; j < tries.length; j++) {
      var i = (j + k0) % tries.length, x = fx + tries[i][0], y = fy + tries[i][1];
      if (A && A.inside(x, y) && !A.solid(x, y) && x > 0 && y > 0 && x < A.w - 1 && y < A.h - 1 && (!A.reachable || A.reachable(x, y))) return { x: x, y: y, friend: f };
    }
    return null;
  };

  /* is there an errand now?  -> { act, x, y } or null */
  R.errand = function (s, id, hour, base, level) {
    if (!base || R.WHO.indexOf(id) < 0) return null;
    if (base.act !== 'work' && base.act !== 'field' && base.act !== 'play') return null;
    if (OD.Weather.is('sandstorm') || OD.Weather.is('heavyRain')) return null;
    if (World.todayEvent && World.todayEvent(s) === 'wedding' && hour >= 17) return null;
    var b = R.block(id, hour);
    if (!b || b.area !== base.area) return null;             // a special day moved them: leave it alone
    var slot = Math.floor(hour), min = (hour - slot) * 60;
    if (slot < Math.ceil(b.start + 0.01) || min >= R.ERRAND_MIN || slot + R.ERRAND_MIN / 60 > b.end) return null;
    var c = R.choose(s, id, hour, base.area, level);
    if (!c || c.best === 'work') return null;
    if (c.best === 'visit') { var v = R.visitSpot(s, id, hour, base.area, level || 0); return v ? { act: 'visit', x: v.x, y: v.y, friend: v.friend } : null; }
    var list = R.spots(base.area)[c.best];
    if (!list.length) return null;
    var i = (R.WHO.indexOf(id) + slot) % list.length, q = list[i];
    return { act: c.best, x: q.x, y: q.y };
  };

  var entry0 = World.entry;
  World.entry = function (s, id, hour) {
    var e = entry0.apply(this, arguments);
    var er = R.errand(s, id, hour, e);
    return er ? { area: e.area, x: er.x, y: er.y, act: er.act } : e;
  };

  /* say a short line once when an errand starts near the farmer; face the well / look up at the rain */
  var update0 = World.update;
  World.update = function (dt, game) {
    update0.apply(this, arguments);
    var s = game.state, pl = game.player;
    if (!s || !s.world || game.mode !== 'play') return;
    var now = game.time || 0;
    R.pending = (R.pending || []).filter(function (b) { if (b.at - now > 10) return false; if (now < b.at) return true; var q = World.people[b.who]; if (q && q.visible && q.area === s.area) World.bubble(b.text, q, 2.8); return false; });
    R.WHO.forEach(function (id) {
      var p = World.people[id];
      if (!p || !p.visible) return;
      if (p.act === 'visit' && !p.moving) {
        var f = World.people[R.PAIRS[id]], vkey = s.day + ':' + Math.floor(s.minute / 60) + ':visit';
        if (f && f.visible && f.area === p.area) {
          p.facing = f.x < p.x - 2 ? 'left' : (f.x > p.x + 2 ? 'right' : (f.y < p.y ? 'up' : 'down'));
          if (!f.moving) f.facing = p.x < f.x - 2 ? 'left' : (p.x > f.x + 2 ? 'right' : (p.y < f.y ? 'up' : 'down'));
          if (R.last[id] !== vkey) {
            R.last[id] = vkey;
            if (pl && p.area === s.area && Math.abs(p.x - pl.x) < 7 * TS && Math.abs(p.y - pl.y) < 5 * TS) {
              var chat = R.CHATS[Math.floor(hash(id, s.day, vkey) * R.CHATS.length)];
              World.bubble(chat[0], p, 2.8);
              R.pending.push({ at: now + 2.4, who: R.PAIRS[id], text: chat[1] });
            }
          }
        }
        return;
      }
      var errand = R.LINES[p.act] ? p.act : null, key = errand ? s.day + ':' + Math.floor(s.minute / 60) + ':' + errand : '';
      if (errand && !p.moving) {
        p.facing = errand === 'drink' ? 'up' : (errand === 'rain' ? 'up' : 'down');
        if (R.last[id] !== key) {
          R.last[id] = key;
          if (pl && p.area === s.area && Math.abs(p.x - pl.x) < 7 * TS && Math.abs(p.y - pl.y) < 5 * TS) {
            var lines = R.LINES[errand], line = lines[Math.floor(hash(id, s.day, key) * lines.length)];
            World.bubble(line, p, 2.8);
          }
        }
      }
    });
  };
  R.reset = function () { R.last = {}; R.pending = []; };
})(window.OD = window.OD || {});
