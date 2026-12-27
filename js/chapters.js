/* Oasis Days — the journey through the lands: missions, farmer level and XP, tool
 * upgrades, and what happens when a land is finished. Data: data-chapters.js. */
(function (OD) {
  'use strict';
  var C = OD.CONFIG;

  /* ---------------- farmer level ---------------- */
  var Level = OD.Level = {};
  Level.level = function (s) {
    var lv = 1;
    OD.LEVELS.forEach(function (l) { if ((s.xp || 0) >= l.xp) lv = l.level; });
    return lv;
  };
  Level.info = function (lv) { return OD.LEVELS[Math.max(0, Math.min(OD.LEVELS.length, lv) - 1)]; };
  Level.next = function (s) { var n = OD.LEVELS[Level.level(s)]; return n ? n.xp : null; };
  /* sum of a bonus (energy, ride, bag, seeds) over every level reached */
  Level.bonus = function (s, key) {
    var lv = Level.level(s), sum = 0;
    OD.LEVELS.forEach(function (l) { if (l.level <= lv && l.bonus[key]) sum += l.bonus[key]; });
    return sum;
  };
  Level.add = function (s, n) {
    if (!n) return;
    var before = Level.level(s);
    s.xp = (s.xp || 0) + n;
    var after = Level.level(s);
    for (var lv = before + 1; lv <= after; lv++) {
      var info = Level.info(lv);
      if (info.bonus.energy) s.energy = Math.min(OD.Game.energyMax(s), s.energy + info.bonus.energy);
      if (OD.Game.state === s) {
        OD.UI.toast('levelUp', { n: lv, bonus: info.text }, 'good');
        OD.Audio.play('levelup');
        OD.UI.missionBanner(OD.t('levelUp', { n: lv, bonus: info.text }), 'level');
      }
    }
  };
  /* "farmer level up" reward: XP up to the next level */
  Level.levelUp = function (s) { var nx = Level.next(s); if (nx !== null) Level.add(s, nx - s.xp); };

  /* ---------------- tools ---------------- */
  var Tools = OD.Tools = {};
  Tools.cur = function (s, kind) { return OD.TOOLS[kind][s.tools[kind]]; };
  Tools.nextOf = function (s, kind) { return OD.TOOLS[kind][s.tools[kind] + 1] || null; };
  Tools.set = function (s, kind, lv) {
    if (lv <= s.tools[kind]) return false;
    s.tools[kind] = lv;
    if (kind === 'can') s.water = OD.Game.capacity();
    return true;
  };
  Tools.buy = function (s, kind) {
    var nx = Tools.nextOf(s, kind);
    if (!nx || s.coins < nx.price) return false;
    s.coins -= nx.price;
    Tools.set(s, kind, s.tools[kind] + 1);
    return true;
  };

  /* ---------------- missions ---------------- */
  OD.MISSION_CHECKS = {
    souqTrip: function (s) { return (s.stats.stored > 0 ? 1 : 0) + (s.stats.soldFromCamel > 0 ? 1 : 0); },
    falajGoal: function (s) { return Math.round(OD.Oasis.progress(s, 'falaj') * 100); },
    turnPlots: function (s) { return Object.keys((s.falaj && s.falaj.turnPlots) || {}).length; },
    level: function (s) { return Level.level(s); },
    goodSoil: function (s) { return Math.min(3, s.stats.bedsRotated || 0) + Math.min(1, s.stats.composted || 0); },      // v4.2
    terWalls: function (s) { return s.terraces ? Object.keys(s.terraces.walls).length : 0; },      // v4.3
    terWadi: function (s) { return s.terraces ? Object.keys(s.terraces.boulders).length : 0; },
    groveRevived: function (s) { return OD.Grove ? OD.Grove.revived(s) : 0; },                 // v2.4
    coastDeep: function (s) { return s.coast ? s.coast.deepest : 0; },                            // v4.0
    coastKinds: function (s) { return s.coast ? Object.keys(s.coast.found).length : 0; },
    coastFriends: function (s) { return s.coast ? Object.keys(s.coast.friends).length : 0; },
    coastDana: function (s) { return s.coast && s.coast.found.dana ? 1 : 0; }
  };
  var Ch = OD.Chapters = { timer: 0 };
  Ch.defaults = function () {
    return { land: 'little', unlocked: { little: true }, done: {}, missions: {}, base: { little: {} }, pendingScene: null, trackerOpen: true };
  };
  Ch.landById = function (id) { return OD.LANDS.filter(function (l) { return l.id === id; })[0]; };
  Ch.landIndex = function (id) { for (var i = 0; i < OD.LANDS.length; i++) if (OD.LANDS[i].id === id) return i; return -1; };
  Ch.unlocked = function (id, s) { s = s || OD.Game.state; return !!(s && s.journey && s.journey.unlocked[id]); };
  Ch.current = function (s) {
    var J = s.journey, side = Ch.landById('coast');                  // v4.0: the side land leads while you are there, and when the main road is finished
    if (side && J.unlocked.coast && !J.done.coast && (s.area === 'coast' || J.done[J.land])) return side;
    return Ch.landById(J.land);
  };
  /* v4.0: open the side lands that wait for this one (land.after) */
  Ch.openSide = function (s, id) {
    OD.LANDS.forEach(function (l) {
      if (l.after !== id || l.soon || s.journey.unlocked[l.id]) return;
      s.journey.unlocked[l.id] = true; s.journey.base[l.id] = JSON.parse(JSON.stringify(s.stats || {}));
    });
  };
  Ch.text = function (s, m) { return m.text.replace(/\{camel\}/g, s.camel ? s.camel.name : C.camelName); };
  Ch.value = function (s, m, land) {
    if (m.check) return OD.MISSION_CHECKS[m.check](s);
    var v = s.stats[m.stat] || 0;
    if (!m.abs) v -= ((s.journey.base[land.id] || {})[m.stat] || 0);
    return Math.max(0, v);
  };
  Ch.progress = function (s, m, land) { return Math.min(m.goal, Ch.value(s, m, land)); };
  Ch.isDone = function (s, m) { return !!s.journey.missions[m.id]; };
  /* the three missions shown in the tracker: the first unfinished main missions of the land */
  Ch.active = function (s) {
    var land = Ch.current(s);
    if (!land || !land.missions) return [];
    return land.missions.filter(function (m) { return !Ch.isDone(s, m); }).slice(0, 3);
  };
  Ch.stars = function (s, land) { return (land.stars || []).filter(function (m) { return Ch.isDone(s, m); }).length; };
  Ch.mainDone = function (s, land) { return (land.missions || []).filter(function (m) { return Ch.isDone(s, m); }).length; };

  /* look for missions that are now complete (lands that are open and not finished, plus their stars) */
  Ch.check = function (s) {
    if (!s || !s.journey) return [];
    var newly = [];
    OD.LANDS.forEach(function (land) {
      if (land.soon || !s.journey.unlocked[land.id]) return;
      (land.missions || []).concat(land.stars || []).forEach(function (m) {
        if (Ch.isDone(s, m)) return;
        if (Ch.value(s, m, land) >= m.goal) {
          var star = (land.stars || []).indexOf(m) >= 0;
          s.journey.missions[m.id] = true;
          newly.push(m);
          Level.add(s, m.xp || (star ? OD.XP.star : OD.XP.mission));
          if (OD.Game.state === s) {
            OD.Audio.play('mission');
            OD.UI.missionBanner(OD.t(star ? 'starDone' : 'missionDone', { m: Ch.text(s, m) }), star ? 'star' : 'mission');
          }
        }
      });
      if (!s.journey.done[land.id] && land.missions.every(function (m) { return Ch.isDone(s, m); })) Ch.finishLand(s, land);
    });
    if (newly.length && OD.Game.state === s && OD.Save) OD.Save.request('mission');
    return newly;
  };
  /* all main missions done: rewards, the next land opens, then a short story scene */
  Ch.finishLand = function (s, land) {
    s.journey.done[land.id] = true;
    var r = land.reward || {};
    if (r.levelUp) Level.levelUp(s);
    if (r.coins) s.coins += r.coins;
    if (r.tool && Tools.set(s, r.tool[0], r.tool[1]) && OD.Game.state === s) OD.UI.toast('toolGot', { tool: OD.TOOLS[r.tool[0]][r.tool[1]].name }, 'good');
    var next = OD.LANDS[Ch.landIndex(land.id) + 1];
    if (next && !next.soon && !s.journey.unlocked[next.id]) {
      s.journey.unlocked[next.id] = true;
      s.journey.land = next.id;
      s.journey.base[next.id] = JSON.parse(JSON.stringify(s.stats));
      if (OD.Game.state === s) OD.UI.toast('newLand', { land: next.name }, 'good');
    }
    Ch.openSide(s, land.id);
    s.journey.pendingScene = land.id;
    if (OD.Game.state === s) { OD.Audio.play('celebrate'); OD.UI.refreshHotbar(); }
  };
  /* every half second: check missions; show a waiting story scene when no menu is open */
  Ch.update = function (dt, game) {
    var s = game.state;
    if (!s || game.mode !== 'play') return;
    Ch.timer -= dt;
    if (Ch.timer <= 0) { Ch.timer = 0.5; Ch.check(s); }
    if (s.journey.pendingScene && !OD.UI.isOpen() && !OD.UI.fading && !game.cutscene && !OD.Oasis.flowAnim) {
      var land = Ch.landById(s.journey.pendingScene);
      s.journey.pendingScene = null;
      OD.UI.openScene(land.scene, land.name + ' — ' + OD.t('landDone'), function () { OD.UI.openJourney(); });
    }
  };
})(window.OD);
