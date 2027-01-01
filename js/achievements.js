/* Oasis Days — v5.3 "My Achievements": one page (Menu > My achievements) with everything the game lets you earn,
 * a gold star on each one you have done and a bar for how far you are on the others; a note pops up the moment
 * you earn a new one. Every achievement is read from what the farm already keeps (counters, lands, the shelf,
 * the album, the fair, the family...), so nothing about playing changes.
 *   SAVE  s.ach = { got: { id: day } } (the day each was first seen done). An older farm: what it has already done
 *         is marked quietly on load (one note says how many), so no flood of notes. SAVE_VERSION stays 7. */
(function (OD) {
  'use strict';
  var A = OD.Ach = {};
  function G() { return OD.Game; }
  function S() { return G() && G().state; }
  function st(s, k) { return (s.stats && s.stats[k]) || 0; }
  function n(v) { v = +v; return isFinite(v) && v > 0 ? v : 0; }
  function land(s, id) { return !!(s.journey && s.journey.unlocked && s.journey.unlocked[id]); }
  function pt(s) { return s.pastimes || null; }
  function trophies(s) { var p = pt(s); return p && p.race && Array.isArray(p.race.trophies) ? p.race.trophies : []; }
  function albumSets(s) {
    var col = (s.world && s.world.collection) || {}, T = OD.TREASURES;
    return T ? T.sets.filter(function (set) { return set.items.every(function (it) { return !!col[it.id]; }); }).length : 0;
  }
  function gold(s) {
    var r = s.fair && s.fair.ribbons, k = 0;
    if (r && typeof r === 'object') Object.keys(r).forEach(function (kind) { k += n(r[kind] && r[kind].gold); });
    return k;
  }
  function villageBuilt(s) { return OD.Grow && OD.GROW ? Object.keys(OD.GROW.projects).filter(function (id) { return OD.Grow.built(s, id); }).length : 0; }
  function landsDone(s) { var d = s.journey && s.journey.done; return d ? Object.keys(d).filter(function (k) { return d[k]; }).length : 0; }

  function size(s, k) { var d = s.trips && s.trips[k]; return d && typeof d === 'object' ? Object.keys(d).length : 0; }      // v5.4

  /* each: [id, group, name, how to get it, function (s) -> [have, need]] */
  var L = [
    ['harvest1', 'Farming', 'First harvest', 'Harvest your first crop.', function (s) { return [st(s, 'harvested'), 1]; }],
    ['harvest100', 'Farming', 'Green fingers', 'Harvest 100 crops.', function (s) { return [st(s, 'harvested'), 100]; }],
    ['harvest500', 'Farming', 'Master farmer', 'Harvest 500 crops.', function (s) { return [st(s, 'harvested'), 500]; }],
    ['plant50', 'Farming', 'Busy planter', 'Plant 50 seeds.', function (s) { return [st(s, 'planted'), 50]; }],
    ['orders10', 'Farming', 'Order helper', 'Fill 10 orders.', function (s) { return [st(s, 'orders'), 10]; }],
    ['earn1000', 'Farming', 'First thousand', 'Earn 1,000 coins.', function (s) { return [st(s, 'earned'), 1000]; }],
    ['earn10000', 'Farming', 'Rich oasis', 'Earn 10,000 coins.', function (s) { return [st(s, 'earned'), 10000]; }],
    ['level5', 'Farming', 'Growing up', 'Reach level 5.', function (s) { return [OD.Level ? OD.Level.level(s) : 1, 5]; }],
    ['level10', 'Farming', 'Oasis legend', 'Reach level 10.', function (s) { return [OD.Level ? OD.Level.level(s) : 1, 10]; }],
    ['year', 'Farming', 'A whole year', 'Farm through all four seasons.', function (s) { return [Math.max(0, (s.day || 1) - 1), OD.SEASON_DAYS * 4]; }],
    ['falaj', 'Journey', 'Water flows again', 'Open the Falaj (finish the Little Farm).', function (s) { return [land(s, 'falaj') ? 1 : 0, 1]; }],
    ['grove', 'Journey', 'Among the palms', 'Open the Palm Grove.', function (s) { return [land(s, 'grove') ? 1 : 0, 1]; }],
    ['terraces', 'Journey', 'Up the mountain', 'Open the Mountain Terraces.', function (s) { return [land(s, 'terraces') ? 1 : 0, 1]; }],
    ['coast', 'Journey', 'To the sea', 'Open the Coast.', function (s) { return [land(s, 'coast') ? 1 : 0, 1]; }],
    ['lands', 'Journey', 'The whole journey', 'Finish all five lands.', function (s) { return [landsDone(s), 5]; }],
    ['camel', 'Animals', 'Best friends', 'Make your camel very happy.', function (s) { return [OD.Camel && s.camel && OD.Camel.tierId(s.camel) === 'veryHappy' ? 1 : 0, 1]; }],
    ['lessons', 'Animals', 'Top of the class', 'Finish all 10 camel lessons (turn them on in Settings if they are off).', function (s) { return [s.lessons && s.lessons.done ? 1 : 0, 1]; }],
    ['trophy', 'Pastimes', 'On the podium', 'Win a trophy at the camel race.', function (s) { return [trophies(s).length, 1]; }],
    ['goldcup', 'Pastimes', 'Gold cup', 'Come first at the camel race.', function (s) { return [trophies(s).filter(function (t) { return t && t.place === 1; }).length, 1]; }],
    ['falcon', 'Pastimes', 'Falcon friend', 'Reach falconry badge level 5.', function (s) { var p = pt(s); return [p && p.falcon ? n(p.falcon.level) : 0, 5]; }],
    ['museum', 'Pastimes', 'Museum keeper', 'Find every treasure for the museum.', function (s) { var p = pt(s), f = p && p.maps && p.maps.found; return [f && typeof f === 'object' ? Object.keys(f).length : 0, OD.TREASURE2 ? OD.TREASURE2.finds.length : 4]; }],
    ['album1', 'Pastimes', 'Collector', 'Complete one set in your album.', function (s) { return [albumSets(s), 1]; }],
    ['album', 'Pastimes', 'Full album', 'Complete every set in your album.', function (s) { return [albumSets(s), OD.TREASURES ? OD.TREASURES.sets.length : 4]; }],
    ['fair', 'Village', 'Blue-ribbon farmer', 'Win a gold ribbon at the Season Fair.', function (s) { return [gold(s), 1]; }],
    ['festival', 'Village', 'Festival star', 'Bring Hessa\'s basket to a festival.', function (s) { var d = s.fest && s.fest.done; return [d ? Object.keys(d).filter(function (k) { return d[k]; }).length : 0, 1]; }],
    ['village', 'Village', 'Good neighbour', 'Help build something for the village.', function (s) { return [villageBuilt(s), 1]; }],
    ['mapper', 'Village', 'On the map', 'Help Wren find the 4 pages of her map.', function (s) { return [s.mapper ? s.mapper.n : 0, 4]; }],      // v5.7
    ['shade', 'Home', 'Cool summer', 'Build every step of the shade house.', function (s) { return [OD.Shade ? OD.Shade.lv(s) : 0, OD.SHADE ? OD.SHADE.steps.length : 3]; }],
    ['stand', 'Home', 'Open for business', 'Build your farm stand.', function (s) { return [s.stand && s.stand.built ? 1 : 0, 1]; }],
    ['workshop', 'Home', 'Handy maker', 'Build the workshop.', function (s) { return [s.workshop && s.workshop.built ? 1 : 0, 1]; }],
    ['house', 'Home', 'Welcome home', 'Build the family house.', function (s) { return [s.family && s.family.lv ? 1 : 0, 1]; }],
    ['stories', 'Home', 'Story time', 'Hear all 8 of Grandma Rose\'s stories.', function (s) { return [s.family && Array.isArray(s.family.heard) ? s.family.heard.length : 0, OD.FAMILY ? OD.FAMILY.stories.length : 8]; }],
    ['decor', 'Home', 'Make it yours', 'Have 10 garden things on your farm.', function (s) { return [Object.keys((s.decor && s.decor.put) || {}).length, 10]; }],
    ['photo', 'Home', 'Say cheese', 'Take a photo of your farm.', function (s) { return [st(s, 'farmPhotos'), 1]; }],
    ['trip', 'Desert', 'Into the sand', 'Ride out on your first desert trip.', function (s) { return [st(s, 'desertTrips'), 1]; }],
    ['wells', 'Desert', 'Water keeper', 'Dig out the 3 buried wells.', function (s) { return [size(s, 'wells'), 3]; }],
    ['truffles', 'Desert', 'Truffle hunter', 'Dig up 20 desert truffles.', function (s) { return [st(s, 'truffles'), 20]; }],
    ['desertfinds', 'Desert', 'Lost and found', 'Find all 12 old things in the desert.', function (s) { return [size(s, 'finds'), 12]; }],
    ['stars', 'Desert', 'Star reader', 'Join all 6 star pictures at your camp.', function (s) { return [size(s, 'stars'), 6]; }]
  ];
  A.list = L.map(function (r) { return { id: r[0], group: r[1], name: r[2], how: r[3], get: r[4] }; });
  A.GROUPS = ['Farming', 'Journey', 'Animals', 'Pastimes', 'Village', 'Home', 'Desert'];

  A.progress = function (a, s) {
    var r; try { r = a.get(s); } catch (e) { r = [0, 1]; }
    var need = Math.max(1, n(r[1])), have = Math.min(need, n(r[0]));
    return { have: have, need: need, done: have >= need };
  };
  A.fresh = function () { return { got: {} }; };
  A.read = function (d) {
    var out = A.fresh(), ids = {};
    A.list.forEach(function (a) { ids[a.id] = true; });
    if (d && d.got && typeof d.got === 'object') Object.keys(d.got).forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(ids, k)) { var v = Math.floor(+d.got[k]); if (isFinite(v) && v >= 1) out.got[k] = Math.min(v, 1e6); }
    });
    return out;
  };
  /* what is done now but not marked yet */
  A.pending = function (s) { var g = (s.ach || (s.ach = A.fresh())).got; return A.list.filter(function (a) { return !g[a.id] && A.progress(a, s).done; }); };
  /* once earned it stays earned, even if the camel gets hungry again or the lessons are turned back on */
  A.isDone = function (a, s) { return !!(s.ach && s.ach.got[a.id]) || A.progress(a, s).done; };
  A.count = function (s) { return A.list.filter(function (a) { return A.isDone(a, s); }).length; };
  function amount(a, p) { var f = function (v) { return v.toLocaleString('en'); };
    return /^level/.test(a.id) ? 'Level ' + p.have + ' of ' + p.need : f(p.have) + ' / ' + f(p.need) + (a.id === 'year' ? ' days' : ''); }
  /* mark the new ones; with quiet, no notes (used when a farm is loaded) */
  A.check = function (s, quiet) {
    var news = A.pending(s); if (!news.length) return [];
    news.forEach(function (a) { s.ach.got[a.id] = s.day || 1; });
    if (!quiet) {
      news.slice(0, 3).forEach(function (a) { OD.UI.toast('plain', { t: '★ Achievement: ' + a.name + '!' }, 'good'); });
      if (news.length > 3) OD.UI.toast('plain', { t: '★ ' + (news.length - 3) + ' more achievements! See Menu > My achievements.' }, 'good');
      if (OD.Audio) OD.Audio.play('chime');
      if (OD.Save && OD.Save.request) OD.Save.request();
    }
    return news;
  };

  /* ---------- the page ---------- */
  A.open = function () {
    var s = S(), UI = OD.UI, E = OD.esc, done = A.count(s), all = A.list.length;
    var html = '<h2>My achievements</h2><p class="sub"><b>' + done + ' of ' + all + '</b> ★ ' + E(done === all ? 'You have done everything. Amazing!' : 'Each one you do gets a gold star.') + '</p>' +
      UI.bar(done / all, 'ach-total') + '<div class="ach-body">';
    A.GROUPS.forEach(function (gname) {
      var items = A.list.filter(function (a) { return a.group === gname; });
      html += '<h3 class="ach-group">' + E(gname) + '</h3><div class="ach-list">' + items.map(function (a) {
        var p = A.progress(a, s), day = s.ach && s.ach.got[a.id]; p.done = A.isDone(a, s);
        return '<div class="ach' + (p.done ? ' done' : '') + '"><span class="ach-star" role="img" aria-label="' + (p.done ? 'done' : 'not done yet') + '">' + (p.done ? '★' : '☆') + '</span><div class="ach-text"><b>' + E(a.name) + '</b>' +
          '<span class="small">' + E(a.how) + (p.done && day ? ' Done on day ' + day + '.' : '') + '</span>' +
          (!p.done && p.need > 1 ? '<div class="ach-bar">' + UI.bar(p.have / p.need) + '<span class="small">' + E(amount(a, p)) + '</span></div>' : '') +
          '</div></div>';
      }).join('') + '</div>';
    });
    UI.open('ach', html + '</div><div class="row">' + UI.btn('achback', 'back') + UI.btn('close', 'close', 'primary') + '</div>');
    return 'ach';
  };

  /* ---------- hooks ---------- */
  var UI = OD.UI, pause0 = UI.openPause;
  UI.openPause = function () {
    pause0.apply(this, arguments);
    var col = document.querySelector('#modal-box .col'), ref = col && col.querySelector('[data-ui="journey"]');
    if (col) { var w = document.createElement('div'); w.innerHTML = UI.btn('achopen', '', '', null, false, null, '★ My achievements'); col.insertBefore(w.firstChild, ref ? ref.nextSibling : null); }
  };
  var extra0 = UI.onModalClickExtra;
  UI.onModalClickExtra = function (a, arg) {
    if (a === 'achopen') { OD.Audio.play('click'); A.open(); return true; }
    if (a === 'achback') { OD.Audio.play('click'); UI.openPause(); return true; }
    return extra0 ? extra0(a, arg) : false;
  };
  function quiet() { return OD.isSelfTest && !OD.testAch; }
  var hud0 = UI.updateHud, lastT = -1;
  UI.updateHud = function (game) {
    var r = hud0.apply(this, arguments);
    if (game && game.state && game.mode === 'play' && !quiet() && !(OD.Bot && OD.Bot.active) && !UI.isOpen() && (lastT < 0 || Math.abs(game.time - lastT) >= 2)) { lastT = game.time; A.check(game.state); }
    return r;
  };
  var start0 = G().start;
  G().start = function (state) {
    var r = start0.apply(this, arguments), s = S();
    if (s) {
      if (!state || !s.ach) s.ach = s.ach || A.fresh();
      var had = A.check(s, true).length;                        // a loaded farm: what it has already done, marked quietly
      if (had && state && !quiet()) setTimeout(function () { OD.UI.toast('plain', { t: '★ You have ' + A.count(s) + ' achievements already! See Menu > My achievements.' }, 'good'); }, 1500);
    }
    lastT = -1;
    return r;
  };
  var from0 = G().fromSaveData;
  G().fromSaveData = function (d) { var s = from0.apply(this, arguments); if (s) s.ach = A.read(d && d.ach); return s; };
})(window.OD);
