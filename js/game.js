/* Oasis Days — game state and rules: the three places and travel, every farming step,
 * the camel's chores, food and rest, the clock, sleeping, saving (with upgrades of old
 * saves) and the souq. Orders and restoration: oasis.js. Weather: weather.js.
 * Camel: camel.js. Bag / storehouse / saddlebags: inventory.js. */
(function (OD) {
  'use strict';
  var C = OD.CONFIG, TS = OD.TILE, Inv = OD.Inv;

  var Game = OD.Game = {
    mode: 'title',        // 'title' while the title menu shows, 'play' afterwards
    state: null,          // everything that is saved
    player: null,
    entities: [],         // the farmer and the camel (a falcon can join later, see entities.js)
    particles: [],
    floaters: [],
    time: 0,              // seconds since the page opened (animation clock)
    saveKey: C.saveKey,   // slot 1's key; see save.js for slots 2 and 3
    slot: 1,              // the save slot being played
    resumed: false,       // true when Continue put you back where you saved (not a fresh morning)
    lateWarned: false,
    exitCooldown: 0,
    cutscene: false,
    lastHour: 0
  };

  function perCrop(fn) { var o = {}; OD.CROP_ORDER.forEach(function (c) { o[c] = fn(c); }); return o; }
  function perFood(fn) { var o = {}; Object.keys(OD.FOODS).forEach(function (f) { o[f] = fn(f); }); return o; }
  function key(x, y) { return x + ',' + y; }

  /* new land: the field is covered with weeds and rocks, except a small starter patch */
  function wildField(s, share, fromRow) {
    var area = OD.Areas.farm, T = OD.MapT;
    for (var y = fromRow || 0; y < area.h; y++) for (var x = 0; x < area.w; x++) {
      if (area.get(x, y) !== T.FIELD || s.plots[key(x, y)]) continue;
      if (x <= 7 && y <= 8) continue;                       // starter patch near the bridge
      var h = OD.Art.hash(x, y, 4242);
      if (share < 1 && h > share) continue;
      if (share >= 1 && OD.Art.hash(x >> 1, y >> 1, 4444) < 0.14) continue;   // v2.2: small bare patches of earth (2x2 clusters) so the wild field does not look tiled
      s.debris[key(x, y)] = OD.Art.hash(x, y, 4343) < 0.35 ? 'rock' : 'weed';
    }
  }

  function newState() {
    var s = {
      version: OD.SAVE_VERSION,
      day: 1,
      minute: C.dayStartMinute,
      area: 'farm',
      coins: C.startCoins,
      energy: C.energyMax,
      tools: { hoe: 0, can: 0, bag: 0 },     // tool levels, see OD.TOOLS
      water: OD.TOOLS.can[0].capacity,
      xp: 0,
      journey: OD.Chapters.defaults(),
      materials: { stone: 0, wood: 0 },
      falaj: { repaired: {}, turnPlots: {}, introSeen: false },
      fields: { falaj: {} },    // plots in other lands (the farm's plots stay in s.plots)
      soil: {}, greens: 0, compost: 0, pit: 0,      // v4.2 "Good Soil" (soil.js)
      beds: {},                 // v4.1 "Garden Beds": area -> bed id -> { crop, n } (beds.js)
      bedTips: {},              // v4.1: the bed tips already shown
      grove: OD.Grove ? OD.Grove.fresh() : null,   // v2.4 Land 3
      coast: OD.Coast ? OD.Coast.fresh() : null,   // v4.0 Land 5
      terraces: OD.Terraces ? OD.Terraces.fresh() : null,   // v4.3 Land 4
      shade: { lv: 0 },         // v4.4 "The Shade House" (shade.js)
      stand: OD.Stand ? OD.Stand.fresh() : null,      // v4.6 "The Farm Stand" (stand.js)
      workshop: OD.Workshop ? OD.Workshop.fresh() : null,      // v4.7 "The Workshop" (workshop.js)
      fair: OD.Fair ? OD.Fair.fresh() : null,      // v4.8 "The Season Fair" (fair.js)
      grow: OD.Grow ? OD.Grow.fresh() : null,      // v5.0 "The Village Grows" (grow.js)
      fest: { done: {} },                           // v2.6 festivals already won
      coop: OD.Critters ? OD.Critters.freshCoop() : null, hives: {},   // v2.7
      seeds: perCrop(function (c) { return C.startSeeds[c] || 0; }),
      bag: perCrop(function () { return 0; }),
      store: perCrop(function (c) { return C.startStore[c] || 0; }),
      food: perFood(function () { return 0; }),
      manure: 0,
      foodEaten: 0,
      restedDay: 0,
      plots: {},            // "x,y" -> { wet, wet2, sand, weed, manured, crop: null | { type, growth, neglect, manured, harvested } }
      debris: {},           // "x,y" -> 'rock' | 'weed' | 'sand' on field tiles not cleared yet
      ditches: {},          // "x,y" -> true: drainage ditches
      trough: 0,
      camel: OD.Camel.defaults(),
      pickups: [],          // things to pick up today: { area, x, y, kind } (dates, seeds, stone, wood)
      special: null,        // the souq's seed of the day
      selected: 0,
      orders: [],
      nextOrderId: 1,
      restore: { given: {}, done: {} },
      settings: JSON.parse(JSON.stringify(OD.Audio.settings)),
      storySeen: false,
      camelNamed: false,
      farmerName: C.farmerName,   // v1.3: shown on Continue, the save slots and the top bar
      look: OD.Look ? OD.Look.saved() : null,   // v1.6: the farmer's look (skin, hair, shirt, hat), from the title screen choice
      calOffset: 0,               // v1.5: day 1 is Winter, day 1 (see seasons.js)
      seedType: 'mint',           // v1.5: the seed chosen in the one seed slot
      stats: {}
    };
    OD.STAT_LIST.forEach(function (k) { s.stats[k] = 0; });
    s.world = OD.World.defaults();      // v1.4: friends, collection, activities, surprises
    s.ranch = OD.Ranch.defaults();      // v1.7: sheep, the barn, the campfire
    OD.Ranch.morning(s);                // dry palm fronds for the first fire
    wildField(s, 1);
    OD.Weather.init(s);
    rollSpecial(s);
    return s;
  }
  Game.newState = newState;

  Game.start = function (state) {
    var fresh = !state;
    Game.state = state || newState();
    if (!state && OD.Calm) OD.Calm.readyPlot(Game.state);      // v3.0 a new farm starts with a small dug plot
    if (fresh) OD.Oasis.initOrders(Game.state);
    var s = Game.state;
    // a v5 save puts you back in the place and on the spot where you saved
    if (OD.World) OD.World.reset();
    if (OD.Ranch) OD.Ranch.pos = {};
    if (OD.Fauna) OD.Fauna.reset();         // v1.8.1: the flock, crows (Mezyona's routine starts again too)
    if (Game.camelEntity) Game.camelEntity.routine = null;
    var r = s.resume || null;
    delete s.resume;
    var sp = OD.Areas.farm.spawn;
    s.area = r ? r.area : 'farm';
    OD.setArea(s.area);
    Game.player = new OD.Player(sp.x, sp.y);
    if (r) {
      Game.player.x = r.x; Game.player.y = r.y; Game.player.facing = r.facing;
      var pt = Game.player.tile();
      if (!OD.Map.inside(pt.x, pt.y) || OD.Map.solid(pt.x, pt.y) || OD.Map.get(pt.x, pt.y) === OD.MapT.EXIT) {
        r = null; s.area = 'farm'; OD.setArea('farm'); Game.player.placeAt(sp.x, sp.y, 'down');
      }
    }
    if (s.camel.riding) {
      if (r) { s.camel.area = s.area; s.camel.x = Game.player.x; s.camel.y = Game.player.y; }
      else s.camel.riding = false;
    }
    Game.resumed = !!r;
    Game.stormWarned = false;
    if (OD.Save) { OD.Save.timer = 0; OD.Save.pending = null; }
    Game.camelEntity = new OD.Camel.Entity(Game);
    Game.entities = [Game.player, Game.camelEntity];
    Game.particles = []; Game.floaters = [];
    Game.mode = 'play';
    Game.cutscene = false;
    Game.exitCooldown = 0;
    Game.lastHour = Math.floor(s.minute / 60);
    OD.Areas.farm.setFlow(s.restore.done.falaj ? OD.Areas.farm.dry.length : 0);
    OD.Oasis.flowAnim = null;
    document.body.classList.remove('at-title');
    Game.lateWarned = s.minute >= 24 * 60;
    OD.Input.clear();
    OD.UI.refreshHotbar();
  };

  Game.canMove = function () { return Game.mode === 'play' && !OD.UI.isOpen() && !OD.UI.fading && !Game.cutscene; };
  Game.capacity = function (s) { s = s || Game.state; return OD.TOOLS.can[s.tools.can].capacity; };
  Game.energyMax = function (s) { s = s || Game.state; return C.energyMax + OD.Level.bonus(s, 'energy'); };
  /* energy for hoe work, made cheaper by a better hoe */
  Game.hoeCost = function (base) { return Math.max(1, Math.round(base * OD.TOOLS.hoe[Game.state.tools.hoe].energy)); };
  /* plots: the farm keeps s.plots (as in older saves); other lands keep s.fields[land] */
  Game.plotStore = function (areaId, s) {
    s = s || Game.state;
    if (areaId === 'farm') return s.plots;
    return s.fields && s.fields[areaId] ? s.fields[areaId] : null;
  };
  Game.allPlotStores = function (s) { s = s || Game.state; return [s.plots].concat(Object.keys(s.fields || {}).map(function (k) { return s.fields[k]; })); };
  Game.eachPlot = function (s, fn) { Game.allPlotStores(s).forEach(function (st) { Object.keys(st).forEach(function (k) { fn(st[k], k, st); }); }); };
  Game.plot = function (x, y) { var st = Game.plotStore(Game.state.area); return st ? st[key(x, y)] || null : null; };
  /* v4.4: does this crop grow on this plot in this season? (the season, or the shade house in summer) */
  Game.growsAt = function (s, st, k, type, sid) {
    sid = sid || OD.Season.id(s);
    if (OD.Shade && st && st === Game.plotStore('farm', s)) { var q = k.split(','); return OD.Shade.grows(s, 'farm', +q[0], +q[1], type, sid); }
    return OD.Season.inSeason(type, sid);
  };
  Game.onFarm = function () { return Game.state.area === 'farm'; };
  Game.fieldHere = function () { return !!Game.plotStore(Game.state.area); };
  Game.stat = function (k, n) { var s = Game.state; s.stats[k] = (s.stats[k] || 0) + (n === undefined ? 1 : n); };

  /* ---------------- per-frame update ---------------- */
  Game.update = function (dt) {
    Game.time += dt;
    updateFx(dt);
    OD.Audio.update(dt, Game);
    if (Game.mode !== 'play') return;
    OD.Oasis.update(dt, Game);
    OD.Chapters.update(dt, Game);
    OD.Falaj.update(dt, Game);
    if (OD.Critters) OD.Critters.update(dt);          // v2.7 gazelles
    OD.Save.update(dt);
    // key presses wait while the screen fades; inside menus they are not used by the farm
    var acts = Game.canMove() ? OD.Input.take() : (OD.UI.isOpen() ? (OD.Input.take(), []) : []);
    var s = Game.state;
    if (Game.canMove()) {
      acts.forEach(handleAction);
      // v1.5: the clock can follow the real UAE time (Settings); then nobody passes out at 02:00
      var real = OD.Clock.real();
      if (real) s.minute = OD.Clock.dubaiMinute();
      else if (!OD.Oasis.flowAnim) s.minute += dt * C.gameMinutesPerSecond;
      hourTick();
      if (!Game.lateWarned && s.minute >= 24 * 60) { Game.lateWarned = true; OD.UI.toast('lateWarn', null, 'warn'); }
      if (!real && s.minute >= C.passOutMinute) {
        if (OD.Kids && OD.Kids.on()) { OD.UI.toast('plain', { t: 'Bedtime! Your farmer goes to sleep. Good night!' }, 'good'); Game.endDay('bedtime'); }   // v2.0: never passes out
        else Game.endDay('passout');
      }
    }
    if (Game.canMove()) OD.World.update(dt, Game);     // villagers follow their day (v1.4)
    if (Game.canMove() && OD.Ranch) OD.Ranch.update(dt, Game);     // the animals and the campfire (v1.7)
    if (Game.cutscene) return;
    for (var i = 0; i < Game.entities.length; i++) Game.entities[i].update(dt, Game);
    if (Game.afterStep) Game.afterStep();        // used by the self-test to stop walking at an exact spot
    if (Game.exitCooldown > 0) Game.exitCooldown -= dt;
    else if (Game.canMove()) checkExit();
  };
  function hourTick() {
    var s = Game.state, h = Math.floor(s.minute / 60);
    while (Game.lastHour < h) {
      Game.lastHour++;
      if (OD.Weather.hour(s) && !Game.stormWarned) { Game.stormWarned = true; OD.UI.toast('camelStorm', { camel: s.camel.name }, 'warn'); }
    }
  }

  function handleAction(a) {
    var s = Game.state;
    if (a === 'action') Game.useAction();
    else if (a === 'next') select((s.selected + 1) % OD.HOTBAR.length);
    else if (a === 'prev') select((s.selected + OD.HOTBAR.length - 1) % OD.HOTBAR.length);
    else if (a === 'menu') OD.UI.openPause();
    else if (a === 'map') OD.UI.openMap();
    else if (a === 'pouch') Game.openPouch();
    else if (a.indexOf('slot') === 0) select(parseInt(a.slice(4), 10));
  }
  function select(i) {
    if (i < 0 || i >= OD.HOTBAR.length) return;
    var s = Game.state;
    // v1.8.2: one seed pouch — choosing it again opens the pouch (the last used seed stays chosen)
    var again = i === OD.SEED_SLOT && s.selected === OD.SEED_SLOT && !OD.seedChosen;
    OD.seedChosen = false;
    s.selected = i; OD.UI.refreshHotbar();
    if (again) { if (OD.UI.openPouch) OD.UI.openPouch(); else Game.nextSeed(); }
  }
  Game.nextSeed = function () {
    var s = Game.state, list = OD.CROP_ORDER, k = list.indexOf(s.seedType);
    for (var n = 1; n <= list.length; n++) { var c = list[(k + n) % list.length]; if (s.seeds[c] > 0) { s.seedType = c; break; } }
    OD.UI.refreshHotbar();
  };
  Game.select = select;
  /* Tab: choose the seed pouch and open it */
  Game.openPouch = function () { var s = Game.state; OD.seedChosen = false; s.selected = OD.SEED_SLOT; OD.UI.refreshHotbar(); if (OD.UI.openPouch) OD.UI.openPouch(); };

  /* ---------------- travel between the three places ---------------- */
  function checkExit() {
    var pt = Game.player.tile();
    if (OD.Map.get(pt.x, pt.y) !== OD.MapT.EXIT) return;
    Game.travel(OD.Map.exitSide(pt.x, pt.y));
  }
  var BACK = { east: 'west', west: 'east', north: 'south', south: 'north' };
  var FACE = { west: 'right', east: 'left', south: 'up', north: 'down' };
  Game.travel = function (dir) {
    var s = Game.state, from = OD.Map, ex = from.exits[dir];
    if (!ex || !ex.to || from.exitLocked(dir)) return false;
    var to = OD.Areas[ex.to], back = BACK[dir], entry = to.exits[back];
    Game.exitCooldown = 99;
    OD.Input.clear();
    OD.Audio.play('travel');
    OD.UI.fadeTravel(function () {
      s.area = to.id;
      OD.setArea(to.id);
      // arrive one step inside the matching edge of the new place
      if (back === 'west' || back === 'east') { Game.player.x = (back === 'west' ? 1 : to.w - 2) * TS + 8; Game.player.y = entry.y * TS + 12; }
      else { Game.player.x = entry.x * TS + 8; Game.player.y = (back === 'north' ? 1 : to.h - 2) * TS + 12; }
      if (OD.Render.snapCamera) OD.Render.snapCamera();
      Game.player.facing = FACE[back];
      var ride = s.camel.riding;
      if (ride) { s.camel.area = to.id; s.camel.x = Game.player.x; s.camel.y = Game.player.y; }
      s.minute += ride ? C.travelMinutes.ride : C.travelMinutes.walk;
      Game.particles = [];
      Game.exitCooldown = C.exitCooldown;
      OD.UI.banner(to.name);
      OD.Save.request('travel');            // written once the fade is over
      if (to.id === 'grove' && s.grove && !s.grove.introSeen) { s.grove.introSeen = true; OD.UI.openScene(OD.Grove.INTRO, OD.PLACES.grove.name); }
      if (to.id === 'coast' && s.coast && !s.coast.introSeen) { s.coast.introSeen = true; OD.UI.openScene(OD.COAST.INTRO, OD.PLACES.coast.name); }
      if (to.id === 'terraces' && s.terraces && !s.terraces.introSeen) { s.terraces.introSeen = true; OD.UI.openScene(OD.TERRACES.INTRO, OD.PLACES.terraces.name); }
      if (to.id === 'falaj' && !s.falaj.introSeen) { s.falaj.introSeen = true; OD.UI.openScene(OD.PEOPLE.khalfan.intro.map(function (l) { return ['khalfan', l]; }), OD.PLACES.falaj.name); }
    });
    return true;
  };

  /* ---------------- what is in front of the farmer ---------------- */
  Game.npcAt = function (x, y) {
    // v1.4: people walk their daily schedules (world.js)
    if (OD.World && Game.state && Game.state.world) return OD.World.personAt(OD.Map.id, x, y);
    var spots = OD.Map.npcSpots || {};
    if (spots.hessa && spots.hessa.x === x && spots.hessa.y === y) return 'hessa';
    if (spots.rashid && spots.rashid.x === x && spots.rashid.y === y && OD.Oasis.rashidHere(Game.state)) return 'rashid';
    if (spots.khalfan && spots.khalfan.x === x && spots.khalfan.y === y) return 'khalfan';
    if (spots.obaid && spots.obaid.x === x && spots.obaid.y === y) return 'obaid';
    return null;
  };
  /* the camel is "in front of you" when the facing tile is the tile she stands on
   * (or you are standing right on top of her, e.g. just after climbing down) */
  Game.camelNear = function () {
    var s = Game.state, c = s.camel, p = Game.player;
    if (c.riding || c.area !== s.area) return false;
    var tg = p.target(), row = Math.floor((c.y - 3) / TS);
    var onTile = tg.y === row && tg.x >= Math.floor((c.x - 6) / TS) && tg.x <= Math.floor((c.x + 6) / TS);
    return onTile || (Math.abs(p.x - c.x) <= 8 && Math.abs(p.y - c.y) <= 8);
  };
  Game.pickupAt = function (x, y) {
    var s = Game.state;
    for (var i = 0; i < s.pickups.length; i++) { var p = s.pickups[i]; if ((p.area || 'path') === s.area && p.x === x && p.y === y) return p; }
    return null;
  };
  function onManureSpot(tg) { var m = OD.Areas.farm.manureSpot; return Game.onFarm() && tg.x === m.x && tg.y === m.y && Game.state.camel.manure > 0; }

  /* What pressing "use" would do right now (for the on-screen hint, the tasks and the self-test). */
  Game.contextAction = function () {
    if (!Game.player) return null;
    var s = Game.state, tg = Game.player.target(), T = OD.MapT, t = OD.Map.get(tg.x, tg.y);
    var item = OD.HOTBAR[s.selected];
    if (t === T.TENT) return 'hintSleep';
    if (t === T.STALL) return 'hintShop';
    if (t === T.STORE) return 'hintStore';
    if (t === T.GHAF) return 'hintRest';
    if (t === T.WELL && item && item.id === 'can') return 'hintFill';          // v1.9.7: the well refills the can
    if (t === T.HOUSE || t === T.TEA || t === T.BOARD || t === T.TOOLBOX || t === T.SIGN || t === T.KEEPER || t === T.WELL || t === T.POTS) return 'hintLook';
    if (t === T.FORGE) return 'hintShop';
    if (t === T.TURNS) return 'hintBoard';
    if (t === T.BROKEN) return 'hintRepair';
    if (t === T.EXIT && OD.Map.exitLocked(OD.Map.exitSide(tg.x, tg.y))) return 'hintLook';
    if (t === T.RUG) return OD.Oasis.rashidHere(s) ? 'hintShop' : 'hintLook';
    if (OD.Coast) { var ch5 = OD.Coast.hint(tg, t); if (ch5) return ch5; }                  // v4.0 the Coast
    if (OD.Terraces) { var th4 = OD.Terraces.hint(tg, t); if (th4) return th4; }           // v4.3 the Mountain Terraces
    if (OD.Desert) { var dh5 = OD.Desert.hint(tg, t); if (dh5) return dh5; }      // v5.4 the desert trips
    if (OD.Mapper) { var mh7 = OD.Mapper.hint(tg); if (mh7) return mh7; }      // v5.7 the map maker
    if (OD.Shade && !s.camel.riding) { var sh4 = OD.Shade.hint(tg, t); if (sh4) return sh4; }      // v4.4 the shade house
    if (OD.Stand && !s.camel.riding) { var st6 = OD.Stand.hint(tg, t); if (st6) return st6; }      // v4.6 the farm stand
    if (OD.Workshop && !s.camel.riding) { var wh7 = OD.Workshop.hint(tg, t); if (wh7) return wh7; }      // v4.7 the workshop
    if (OD.Family && !s.camel.riding) { var fh2 = OD.Family.hint(tg, t); if (fh2) return fh2; }      // v5.2 the family house
    if (OD.Fair && !s.camel.riding) { var fh8 = OD.Fair.hint(tg); if (fh8) return fh8; }      // v4.8 the fair board
    if (OD.Grow && !s.camel.riding) { var gh9 = OD.Grow.hint(tg); if (gh9) return gh9; }      // v5.0 the village's building sites
    if (OD.Grove && !s.camel.riding) { var gh = OD.Grove.hint(tg, t, item); if (gh) return gh; }
    if (OD.Soil && !s.camel.riding) { var sh = OD.Soil.hint(tg, t, item); if (sh) return sh; }      // v4.2 the compost pit, compost on a bed
    if (OD.Critters && !s.camel.riding) { var ch2 = OD.Critters.hint(tg, t); if (ch2) return ch2; }      // v2.7 coop, hives      // v2.4 the Palm Grove
    if (OD.Ranch && !s.camel.riding) { var rh = OD.Ranch.hint(tg, t, item); if (rh) return rh; }
    if (Game.npcAt(tg.x, tg.y)) return 'hintTalk';
    if (OD.Pastimes) { var ph = OD.Pastimes.hint(tg, t, item); if (ph) return ph; }        // v1.9: the pastimes' places and the shovel
    if (OD.World && s.world && (OD.World.goatAt(s, s.area, tg.x, tg.y) || OD.World.animalAt(tg.x, tg.y))) return 'hintLook';
    if (s.camel.riding) return 'hintDismount';
    if (t === T.FEEDER) return 'hintCamel';
    if (t === T.TROUGH) return item.id === 'can' ? 'hintTrough' : 'hintLook';
    if (onManureSpot(tg)) return 'hintCollect';
    if (Game.pickupAt(tg.x, tg.y)) return 'wildPick';
    if (Game.camelNear()) return 'hintCamel';
    if (t === T.SPRING) return item.id === 'can' ? 'hintFill' : 'hintLook';
    var pl = Game.fieldHere() ? Game.plot(tg.x, tg.y) : null;
    if (pl && pl.weed) return 'hintPull';
    if (pl && pl.sand) return item.id === 'hoe' ? 'hintClear' : null;
    if (pl && pl.crop && OD.cropRipe(pl.crop)) return 'hintHarvest';
    if (item.kind === 'food') return 'hintEat';
    if (item.id === 'can' && t === T.WATER) return 'hintFill';
    var deb = Game.onFarm() ? s.debris[key(tg.x, tg.y)] : null;
    if (item.id === 'hoe' && deb) return 'hintClear';
    if (item.id === 'hoe' && t === T.FIELD && !pl) return 'hintDig';
    if (item.id === 'hoe' && Game.onFarm() && OD.Map.ditchable(tg.x, tg.y) && !s.ditches[key(tg.x, tg.y)]) return 'hintDitch';
    if (item.id === 'can' && pl && !pl.wet) return 'hintWater';
    if (item.id === 'can' && pl && pl.crop && OD.Weather.is('hot') && pl.wet && !pl.wet2) return 'hintWater2';
    if (item.kind === 'manure' && pl && s.manure > 0) return 'hintManure';
    if (item.kind === 'seed' && pl && !pl.crop) { var fc = OD.Soil ? OD.Soil.forecast(tg, item.id) : 0; return fc > 0 ? 'hintPlantUp' : fc < 0 ? 'hintPlantDown' : 'hintPlant'; }
    return null;
  };

  function spend(cost) {
    if (OD.Kids && OD.Kids.on()) cost = Math.ceil(cost / 2);          // v2.0 Little Farmers: half the energy for every action
    if (Game.state.energy < cost) { OD.UI.toast('tooTired', null, 'warn'); return false; }
    Game.state.energy = Math.max(0, Game.state.energy - cost);
    return true;
  }
  Game.spend = spend;
  Game.harvestTile = function (tg, pl) { return harvest(tg, pl, true); };     // v4.1 (beds.js)
  Game.floater = function (tg, text, color, icon) { floater(tg, text, color, icon); };

  /* The one "use" button. */
  Game.useAction = function () {
    Game.useCount = (Game.useCount || 0) + 1;      // v2.2: a tip steps aside after the first action
    var s = Game.state, p = Game.player, tg = p.target(), T = OD.MapT, t = OD.Map.get(tg.x, tg.y);
    var camelName = s.camel.name, item = OD.HOTBAR[s.selected];
    if (t === T.TENT) { if (s.camel.riding) Game.dismount(true); OD.Audio.play('door'); OD.UI.openSleep(); return 'sleep-menu'; }
    if (t === T.STALL) { OD.Audio.play('talk'); OD.UI.openShop(); return 'shop'; }
    if (t === T.STORE) { OD.Audio.play('door'); OD.UI.openStore(); return 'store'; }
    if (t === T.HOUSE) { OD.UI.openHouse(); return 'house'; }
    if (t === T.TEA) { OD.UI.openTea(); return 'tea'; }
    if (t === T.RUG) { if (OD.Oasis.rashidHere(s)) OD.UI.openCaravan(); else OD.UI.toast('caravanEmpty'); return 'caravan'; }
    if (t === T.BOARD) { OD.UI.openTasks(); return 'tasks'; }
    if (t === T.TOOLBOX) { OD.UI.openToolbox(); return 'toolbox'; }
    if (t === T.SIGN) { OD.UI.toast((OD.Map.signText || {})[key(tg.x, tg.y)] || 'signFarm'); return 'sign'; }
    if (t === T.GHAF) return Game.rest();
    if (t === T.FORGE) { OD.Audio.play('store'); OD.UI.openForge(); return 'forge'; }
    if (t === T.TURNS) { OD.UI.openKhalfan('turns'); return 'turns'; }
    if (t === T.KEEPER) { OD.UI.openKhalfan('turns'); return 'keeper'; }
    if (t === T.BROKEN) { OD.UI.openRepair(OD.Map.sectionAt(tg.x, tg.y)); return 'repair'; }
    if (t === T.WELL) { if (item.id === 'can') return useCan(tg, T.WATER, null); OD.UI.toast('wellLook'); return 'look'; }
    if (t === T.POTS) { OD.UI.toast('potsLook'); return 'look'; }
    if (t === T.EXIT && OD.Map.exitLocked(OD.Map.exitSide(tg.x, tg.y))) { OD.UI.toast(OD.Map.exits[OD.Map.exitSide(tg.x, tg.y)].lockText || 'rockfall', null, 'warn'); return 'locked'; }
    if (OD.Coast) { var co5 = OD.Coast.use(tg, t); if (co5) return co5; }                     // v4.0 the Coast
    if (OD.Terraces) { var te4 = OD.Terraces.use(tg, t); if (te4) return te4; }              // v4.3 the Mountain Terraces
    if (OD.Desert) { var ud5 = OD.Desert.use(tg, t); if (ud5) return ud5; }      // v5.4 the desert trips
    if (OD.Mapper) { var mu7 = OD.Mapper.use(tg); if (mu7) return mu7; }      // v5.7 the map maker
    if (OD.Shade && !s.camel.riding) { var us4 = OD.Shade.use(tg, t); if (us4) return us4; }      // v4.4 the shade house
    if (OD.Stand && !s.camel.riding) { var us6 = OD.Stand.use(tg, t); if (us6) return us6; }      // v4.6 the farm stand
    if (OD.Workshop && !s.camel.riding) { var us7 = OD.Workshop.use(tg, t); if (us7) return us7; }      // v4.7 the workshop
    if (OD.Family && !s.camel.riding) { var uf2 = OD.Family.use(tg, t); if (uf2) return uf2; }      // v5.2 the family house
    if (OD.Fair && !s.camel.riding) { var us8 = OD.Fair.use(tg); if (us8) return us8; }      // v4.8 the fair board
    if (OD.Grow && !s.camel.riding) { var us9 = OD.Grow.use(tg); if (us9) return us9; }      // v5.0 the village's building sites
    if (OD.Grove && !s.camel.riding) { var gr = OD.Grove.use(tg, t, item); if (gr) return gr; }
    if (t === T.COMPOST && !s.camel.riding) return OD.Soil.openPit();                     // v4.2
    if (OD.Critters && !s.camel.riding) { var cr2 = OD.Critters.use(tg, t); if (cr2) return cr2; }      // v2.7 coop, hives      // v2.4 the Palm Grove
    if (OD.Ranch && !s.camel.riding) { var rr = OD.Ranch.use(tg, t, item); if (rr) return rr; }     // v1.7: animals, the barn, the fire, the plough
    var npc = Game.npcAt(tg.x, tg.y);
    if (npc) {
      if (npc === 'rashid') { OD.UI.openCaravan(); return 'caravan'; }
      if (npc === 'khalfan') { OD.UI.openKhalfan('turns'); return 'khalfan'; }
      if (npc === 'obaid') { OD.UI.openForge(); return 'forge'; }
      OD.UI.openPerson(npc); return 'talk';           // talk, gifts, and what they offer (v1.4)
    }
    if (OD.Pastimes) { var pr = OD.Pastimes.use(tg, t, item); if (pr) return pr; }          // v1.9: the pastimes' places and the shovel
    if (OD.World.goatAt(s, s.area, tg.x, tg.y)) { OD.World.findGoat(s); return 'goat'; }
    var pet = OD.World.animalAt(tg.x, tg.y);
    if (pet) { OD.Audio.play(pet.kind === 'cat' ? 'click' : 'pickup'); OD.UI.toast('plain', { t: pet.kind === 'cat' ? 'The cat purrs and rubs against your leg.' : 'The chicken clucks and hurries away.' }); pet.t = 0; return 'pet'; }
    if (s.camel.riding) return Game.dismount();
    if (t === T.FEEDER) return Game.feedCamel();
    if (t === T.TROUGH) {
      if (item.id !== 'can') { OD.UI.toast('troughLook', { n: s.trough, max: C.troughCapacity }); return 'look'; }
      if (s.trough >= C.troughCapacity) { OD.UI.toast('troughFull'); return 'none'; }
      if (s.water <= 0) { OD.UI.toast('canEmpty', null, 'warn'); return 'none'; }
      OD.Camel.fillTrough(s); OD.Audio.play('water');
      Game.burst(tg, ['#9adcf0', '#3a9cc2'], 6, -1);
      OD.UI.toast('troughFilled', { n: s.trough, max: C.troughCapacity }, 'good'); return 'trough';
    }
    if (onManureSpot(tg)) {
      var n = s.camel.manure; s.manure += n; s.camel.manure = 0;
      OD.Audio.play('manure'); OD.UI.toast('manureGot', { n: n }, 'good'); OD.UI.refreshHotbar(); return 'collect';
    }
    var pk = Game.pickupAt(tg.x, tg.y);
    if (pk) return pickUp(pk);
    if (Game.camelNear()) { OD.Audio.play('camel'); OD.UI.openCamel(); return 'camel'; }
    if (t === T.SPRING && item.id !== 'can') { OD.UI.toast('springLevel', { level: OD.t('level' + OD.Weather.waterLevel().replace(/^./, function (c) { return c.toUpperCase(); })) }); return 'look'; }
    var pl = Game.fieldHere() ? Game.plot(tg.x, tg.y) : null;
    if (pl && pl.weed) return pullWeed(tg, pl);
    if (pl && pl.crop && OD.cropRipe(pl.crop) && !pl.sand) {
      var bed0 = OD.Beds ? OD.Beds.before(s.area, tg) : null;      // v4.1: a tidy bed is picked all at once
      var hr = harvest(tg, pl);
      if (hr === 'harvest' && bed0) OD.Beds.harvest(tg, bed0);
      return hr;
    }
    // v1.5: hand-pollinate a grown date palm in spring for a double summer harvest
    if (pl && pl.crop && OD.CROPS[pl.crop.type].pollinate === OD.Season.id(s) && !pl.crop.pollinated && OD.cropStage(pl.crop) >= 2) {
      if (!spend(1)) return 'tired';
      pl.crop.pollinated = true; Game.player.actT = 1;
      Game.burst(tg, ['#fff6c0', '#f2e0a0', '#ffffff'], 10, -2); OD.Audio.play('harvest'); OD.UI.toast('pollinated', null, 'good');
      return 'pollinate';
    }
    if (item.kind === 'food') return Game.eat(item.id);
    p.actT = 1;
    if (item.id === 'hoe') return useHoe(tg, t, pl);
    if (item.id === 'can') return useCan(tg, t, pl);
    if (item.kind === 'manure') return useManure(tg, pl);
    if (item.kind === 'compost') return OD.Soil.useCompost(tg);      // v4.2
    return plant(tg, pl, item.id);
  };
  /* after "plant anyway" in the out-of-season question */
  Game.plantAnyway = function (tg, type) {
    var pl = Game.plot(tg.x, tg.y);
    return plant(tg, pl, type, true);
  };

  function growInfo(pl) {
    var left = Math.ceil(OD.cropTotalDays(pl.crop.type) - pl.crop.growth);
    OD.UI.toast('growing', { crop: OD.CROPS[pl.crop.type].name, n: left });
  }

  /* hoe: clear rocks / weeds / sand, dig the field, or dig a drainage ditch on sand beside it */
  function useHoe(tg, t, pl) {
    var s = Game.state, k = key(tg.x, tg.y), E = C.energyCost, H = Game.hoeCost;
    if (!Game.fieldHere()) { OD.UI.toast('cantTill', null, 'warn'); return 'none'; }
    if (pl && pl.sand) {
      if (!spend(H(E.clearSand))) return 'tired';
      pl.sand = false; Game.burst(tg, ['#ecd29a', '#d8b979'], 8, -1); OD.Audio.play('clear'); OD.UI.toast('sandCleared'); return 'clear-sand';
    }
    var deb = Game.onFarm() ? s.debris[k] : null;
    if (deb) {
      var cost = H(deb === 'rock' ? E.clearRock : (deb === 'sand' ? E.clearSand : E.clearWeeds));
      if (!spend(cost)) return 'tired';
      delete s.debris[k];
      Game.burst(tg, deb === 'rock' ? ['#9a8f84', '#7c726a', '#bdb3a6'] : (deb === 'sand' ? ['#ecd29a', '#d8b979'] : ['#6a8f2a', '#87a83a', '#9a6a3e']), 9, -1.2);
      OD.Audio.play(deb === 'rock' ? 'rock' : 'clear');
      if (OD.Soil && deb !== 'sand' && deb !== 'rock') OD.Soil.green(s, tg);      // v4.2: greens for the compost pit
      if (deb !== 'sand') { Game.stat('cleared'); OD.Level.add(s, OD.XP.clear); }
      if (deb === 'rock') { s.materials.stone += OD.FALAJ.rockStone; OD.UI.toast('stonesGot', { n: OD.FALAJ.rockStone }, 'good'); }
      else OD.UI.toast('cleared');
      OD.World.dig(s, tg);                       // v1.4: sometimes an old coin or shell turns up
      return 'clear-' + deb;
    }
    if (pl && pl.crop) { growInfo(pl); return 'info'; }
    if (pl && OD.Beds && OD.Beds.clearSign(s.area, tg)) return 'bed-clear';      // v4.1: the hoe on an empty bed wipes its sign
    if (pl && OD.Soil && OD.Soil.look(tg)) return 'none';      // v4.2: the hoe reads the soil of the bed
    if (pl) { OD.UI.toast('alreadyTilled'); return 'none'; }
    if (t === OD.MapT.FIELD) {
      if (!spend(H(E.hoe))) return 'tired';
      Game.plotStore(s.area)[k] = { wet: OD.Weather.rainy(), wet2: OD.Weather.rainy(), sand: false, weed: false, manured: false, crop: null };
      OD.Falaj.soakNew(s, s.area, tg.x, tg.y);
      Game.burst(tg, ['#9a6a3e', '#c9a066', '#7d5230'], 7, -1);
      OD.Audio.play('dig');
      OD.World.dig(s, tg);
      return 'till';
    }
    if (OD.Map.ditchable(tg.x, tg.y)) {
      if (s.ditches[k]) { OD.UI.toast('ditchHere'); return 'none'; }
      if (!spend(H(E.ditch))) return 'tired';
      s.ditches[k] = true;
      Game.burst(tg, ['#9a6a3e', '#7d5230'], 8, -1); OD.Audio.play('dig');
      OD.UI.toast('ditchDug', null, 'good'); return 'ditch';
    }
    OD.UI.toast('cantTill', null, 'warn'); return 'none';
  }

  function useCan(tg, t, pl) {
    var s = Game.state, T = OD.MapT;
    if (t === T.WATER || t === T.SPRING) {
      var amount = OD.Weather.refill(Game.capacity());
      if (s.water >= amount) { OD.UI.toast('canFull'); return 'none'; }
      s.water = amount;
      Game.burst(tg, ['#9adcf0', '#3a9cc2'], 8, -1.5);
      OD.Audio.play('refill');
      OD.UI.toast(OD.Weather.is('drought') ? 'halfRefill' : 'refilled', null, OD.Weather.is('drought') ? 'warn' : 'good');
      return 'refill';
    }
    if (!pl) { OD.UI.toast('waterSoil'); return 'none'; }
    if (pl.sand) { OD.UI.toast('sandOnPlot', null, 'warn'); return 'none'; }
    var why = Game.waterWhy(pl);
    if (why) {
      var bw = OD.Beds ? OD.Beds.water(tg, null) : null;       // v4.1: this tile is wet, but a tidy bed may still be thirsty
      if (bw) return bw;
      OD.UI.toast(why); return 'none';
    }
    if (s.water <= 0) { OD.UI.toast('canEmpty', null, 'warn'); return 'none'; }
    if (!spend(C.energyCost.water)) return 'tired';
    var r = Game.waterTile(tg, pl);
    OD.Audio.play('water'); OD.Audio.play('pour');      // v1.7: the splash and the pour
    if (r === 'water2') OD.UI.toast('waterAgain', null, 'good');
    if (OD.Beds) OD.Beds.water(tg, r);                  // v4.1: a tidy bed is watered all at once
    return r;
  }
  /* why a tile needs no water now ('' = it does): wet already, or a hot day's second watering before noon */
  Game.waterWhy = function (pl) {
    var hot = OD.Weather.is('hot');
    if (pl.wet && !(hot && pl.crop && !pl.wet2)) return 'alreadyWet';
    if (pl.wet && hot && Game.state.minute < C.hotSecondWaterMinute) return 'waterAfterNoon';
    return '';
  };
  /* pour one can of water on a tile (water and energy are checked and paid by the caller) */
  Game.waterTile = function (tg, pl) {
    var s = Game.state, hot = OD.Weather.is('hot'), second = pl.wet;
    s.water -= 1;
    if (second) pl.wet2 = true; else pl.wet = true;
    if (!hot || (OD.Shade && OD.Shade.shaded(s, s.area, tg.x, tg.y))) pl.wet2 = true;      // v4.4: under the shade house one watering is enough
    if (!OD.Fx) Game.burst(tg, ['#9adcf0', '#6cc8e8', '#ffffff'], 9, 0.5);      // v4.5: fx.js draws the drops
    return second ? 'water2' : 'water';
  };

  function useManure(tg, pl) {
    var s = Game.state;
    if (s.manure <= 0) { OD.UI.toast('noManure', { camel: s.camel.name }, 'warn'); return 'none'; }
    if (!pl) { OD.UI.toast('needTilled'); return 'none'; }
    if (pl.sand) { OD.UI.toast('sandOnPlot', null, 'warn'); return 'none'; }
    if (pl.crop) {
      var c = pl.crop;
      if (c.manured || c.harvested || OD.cropRipe(c)) { OD.UI.toast('alreadyManured'); return 'none'; }
      if (!spend(C.energyCost.manure)) return 'tired';
      c.manured = true; c.growth = Math.min(OD.cropTotalDays(c.type), c.growth + 1);
    } else {
      if (pl.manured) { OD.UI.toast('alreadyManured'); return 'none'; }
      if (!spend(C.energyCost.manure)) return 'tired';
      pl.manured = true;
    }
    s.manure -= 1;
    Game.burst(tg, ['#5e3f24', '#7d5a38'], 6, -0.5);
    OD.Audio.play('manure');
    OD.UI.toast('manured', null, 'good');
    OD.UI.refreshHotbar();
    return 'manure';
  }

  function plant(tg, pl, type, force) {
    var s = Game.state;
    if (!Game.fieldHere() || !pl) { OD.UI.toast('needTilled'); return 'none'; }
    if (pl.sand) { OD.UI.toast('sandOnPlot', null, 'warn'); return 'none'; }
    if (pl.crop) { growInfo(pl); return 'info'; }
    if (s.seeds[type] <= 0) { OD.UI.toast('noSeeds', null, 'warn'); return 'none'; }
    // v1.5: out of season? ask first (the seed would just wait in the ground)
    if (!force && !Game.growsAt(s, Game.plotStore(s.area, s), key(tg.x, tg.y), type)) { OD.UI.openSeasonWarn('plant', type, tg); return 'season-warn'; }
    if (!spend(C.energyCost.plant)) return 'tired';
    s.seeds[type] -= 1;
    pl.crop = { type: type, growth: pl.manured ? 1 : 0, neglect: 0, manured: !!pl.manured, harvested: false };
    pl.manured = false;
    Game.stat('planted');
    if (OD.Beds) OD.Beds.planted(s.area, tg, type);      // v4.1: the first seed in a bed chooses its crop
    if (OD.Soil) OD.Soil.planted(s.area, tg, type);      // v4.2: crop rotation; tired soil is slower
    OD.Falaj.soakNew(s, s.area, tg.x, tg.y);
    Game.burst(tg, ['#4a2e16', '#7cc04a'], 5, -0.5);
    OD.Audio.play('seed');
    OD.UI.refreshHotbar();
    return 'plant';
  }

  function pullWeed(tg, pl) {
    if (!spend(C.energyCost.pullWeed)) return 'tired';
    pl.weed = false;
    if (OD.Soil) OD.Soil.green(Game.state, tg);           // v4.2: greens for the compost pit
    Game.player.actT = 1;
    Game.burst(tg, ['#6a8f2a', '#87a83a', '#9a6a3e'], 8, -1.5);
    OD.Audio.play('weed');
    OD.UI.toast('weedPulled');
    return 'weed';
  }

  /* quiet: one tile of a whole-bed harvest (v4.1): no toast, sound or jump of its own */
  function harvest(tg, pl, quiet) {
    var s = Game.state, crop = pl.crop, def = OD.CROPS[crop.type];
    if (!spend(C.energyCost.harvest)) return 'tired';
    var where = Inv.harvest(s, crop.type);
    if (crop.pollinated) { Inv.harvest(s, crop.type); Game.stat('harvested'); }     // hand-pollinated palm: double harvest
    Game.stat('harvested'); Game.stat('harvested_' + crop.type);
    if (OD.Soil) OD.Soil.picked(s.area, tg, crop.type);     // v4.2: good soil gives a little more
    OD.Level.add(s, OD.XP.harvest);
    // a crop the falaj watered during its turn counts for the Falaj missions
    if (crop.turnWatered) {
      Game.stat('turnHarvests');
      var plotId = OD.Map.plotAt ? OD.Map.plotAt(tg.x, tg.y) : null;
      if (plotId) s.falaj.turnPlots[plotId] = true;
    }
    if (def.regrow > 0) { crop.growth = OD.cropTotalDays(crop.type) - def.regrow; crop.harvested = true; }
    else pl.crop = null;
    if (!quiet) floater(tg, '+1', def.color, OD.Fx ? null : crop.type);      // a whole bed shows one "+n" over the plant you picked
    if (!OD.Fx) Game.burst(tg, ['#fff6c0', def.color], 8, -1.5);      // v4.5: fx.js draws the sparkles and the flying crop
    if (quiet) return where;
    Game.player.actT = 1;
    OD.Audio.play('harvest'); OD.Audio.play('bag');      // v1.7: the pluck, then into the bag
    Game.player.happyUntil = Game.time + 0.75;            // v1.8: a small jump of joy after the harvest pose
    OD.UI.toast(where === 'bag' ? 'harvested' : 'harvestToStore', { crop: def.name }, where === 'bag' ? 'good' : '');
    return 'harvest';
  }

  function pickUp(pk) {
    var s = Game.state;
    s.pickups = s.pickups.filter(function (x) { return x !== pk; });
    if (pk.kind === 'dates') { s.food.dateSnack += 1; OD.UI.toast('pickedDates', null, 'good'); }
    else if (pk.kind === 'stone') { s.materials.stone += pk.n || 2; OD.UI.toast('stonesGot', { n: pk.n || 2 }, 'good'); }
    else if (pk.kind === 'wood') { s.materials.wood += pk.n || 1; OD.UI.toast('woodGot', { n: pk.n || 1 }, 'good'); }
    else if (pk.kind === 'frond') { s.ranch.firewood += 1; OD.UI.toast('frondGot', { n: s.ranch.firewood }, 'good'); }
    else { s.seeds[pk.seed] += pk.n; OD.UI.toast('pickedSeeds', { seed: OD.CROPS[pk.seed].seed.toLowerCase(), n: pk.n }, 'good'); }
    OD.Audio.play('pickup'); OD.Audio.play('bag');
    OD.UI.refreshHotbar();
    return 'pickup';
  }

  /* ---------------- the camel ---------------- */
  Game.feedCamel = function () {
    var s = Game.state, r = OD.Camel.feed(s), name = s.camel.name;
    if (r === 'already') OD.UI.toast('camelAlreadyFed', { camel: name });
    else if (r === 'none') OD.UI.toast('noAlfalfa', null, 'warn');
    else { OD.Audio.play('chew'); OD.Audio.play('camel'); OD.UI.toast('fedCamel', { camel: name }, 'good'); }
    return r;
  };
  Game.petCamel = function () {
    var s = Game.state, r = OD.Camel.pet(s);
    if (r === 'already') OD.UI.toast('pettedAlready', { camel: s.camel.name });
    else { OD.Audio.play('pet'); OD.UI.toast('petted', { camel: s.camel.name }, 'good'); hearts(); }
    return r;
  };
  function hearts() {
    var c = Game.state.camel;
    for (var i = 0; i < 5; i++) Game.particles.push({ x: c.x - 6 + Math.random() * 12, y: c.y - 26, vx: (Math.random() - 0.5) * 10, vy: -20 - Math.random() * 10, life: 1, c: '#e0406a', grav: -40 });
  }
  Game.ride = function () {
    var s = Game.state, c = s.camel;
    if (c.riding || c.area !== s.area) return false;
    if (OD.Entity.blocked(c.x, c.y, Game.player.box)) return false;      // v1.9.7: never ride into a wall
    c.riding = true; c.coming = null;
    Game.player.x = c.x; Game.player.y = c.y;
    OD.Audio.play('camel');
    OD.UI.toast('rideOn', { camel: c.name });
    return true;
  };
  /* climb down: the camel stays where she is, you step beside her */
  Game.dismount = function (quiet) {
    var s = Game.state, c = s.camel, p = Game.player;
    if (!c.riding) return 'none';
    var spots = [[0, 10], [0, -10], [12, 0], [-12, 0], [0, 0]], box = p.box;
    for (var i = 0; i < spots.length; i++) {
      var nx = p.x + spots[i][0], ny = p.y + spots[i][1];
      if (!OD.Entity.blocked(nx, ny, box)) {
        c.riding = false; c.x = p.x; c.y = p.y; c.area = s.area; c.facing = p.camelFacing || 'left';
        p.x = nx; p.y = ny;
        if (!quiet) OD.UI.toast('rideOff', { camel: c.name });
        return 'dismount';
      }
    }
    OD.UI.toast('noRideHere', null, 'warn');
    return 'none';
  };

  /* ---------------- food and rest ---------------- */
  Game.eat = function (id) {
    var s = Game.state, f = OD.FOODS[id];
    if (!f) return 'none';
    if (s.food[id] <= 0) { OD.UI.toast('noFood', { food: f.name }, 'warn'); return 'none'; }
    if (s.energy >= Game.energyMax()) { OD.UI.toast('energyFull'); return 'none'; }
    if (s.foodEaten >= C.foodPerDay) { OD.UI.toast('full', null, 'warn'); return 'none'; }
    s.food[id] -= 1; s.foodEaten += 1;
    s.energy = Math.min(Game.energyMax(), s.energy + f.energy);
    var pt = Game.player.tile();
    floater({ x: pt.x, y: pt.y - 1 }, '+' + f.energy, '#ffd25a', id);
    OD.Audio.play('eat');
    OD.UI.toast('ate', { food: f.name, e: f.energy }, 'good');
    OD.UI.refreshHotbar();
    return 'eat';
  };
  Game.rest = function () {
    var s = Game.state;
    if (s.restedDay === s.day) { OD.UI.toast('restedAlready', null, 'warn'); return 'none'; }
    if (s.energy >= Game.energyMax()) { OD.UI.toast('energyFull'); return 'none'; }
    s.restedDay = s.day;
    if (s.area === 'falaj') Game.stat('valleyRests');
    s.energy = Math.min(Game.energyMax(), s.energy + C.ghafRestEnergy);
    s.minute += C.ghafRestMinutes;
    var pt = Game.player.tile();
    floater({ x: pt.x, y: pt.y - 1 }, '+' + C.ghafRestEnergy, '#ffd25a', null);
    OD.Audio.play('rest');
    OD.UI.toast('rested', { e: C.ghafRestEnergy }, 'good');
    return 'rest';
  };

  /* ---------------- crop care ---------------- */
  /* how neglected a crop is: 'healthy' | 'thirsty' | 'stopped' | 'wilted' */
  Game.care = function (crop) {
    var m = OD.CROPS[crop.type].tough ? 2 : 1, n = crop.neglect || 0, N = C.neglect;
    if (n >= N.wilted * m) return 'wilted';
    if (n >= N.stopped * m) return 'stopped';
    if (n >= N.thirsty * m) return 'thirsty';
    return 'healthy';
  };
  /* Night: watered crops grow (half with weeds); neglected ones go thirsty -> stopped -> wilted ->
   * dead after 4 days in a row (8 for date palms). A wilted crop that is watered recovers first. */
  Game.growOvernight = function (weatherKind) {
    var s = Game.state, hot = (weatherKind || s.weather) === 'hot', died = 0, wilting = 0, anyCrop = false, sid = OD.Season.id(s), stagesUp = 0;
    Game.eachPlot(s, function (pl, k, st) {
      var c = pl.crop;
      if (c) anyCrop = true;
      // v1.5: a crop out of its season rests in the ground: it neither grows nor dries out
      if (c && !pl.sand && !Game.growsAt(s, st, k, c.type, sid)) { c.neglect = 0; c.resting = true; }
      else if (c && !pl.sand) {
        c.resting = false;
        var m = OD.CROPS[c.type].tough ? 2 : 1, need = hot ? (pl.wet && pl.wet2) : pl.wet;
        if (need) {
          var wasWilted = (c.neglect || 0) >= C.neglect.wilted * m;
          c.neglect = 0;
          // v1.5: out of season a crop waits; trees grow all year but only ripen in their fruit season
          var st0 = OD.cropStage(c);
          if (!wasWilted && (!OD.CROPS[c.type].tree || OD.Season.canGrow(c, sid))) c.growth = Math.min(OD.cropTotalDays(c.type), c.growth + (pl.weed ? C.weedGrowth : 1));
          if (OD.cropStage(c) !== st0) stagesUp++;      // v1.7: a soft chime in the morning
        } else {
          c.neglect = (c.neglect || 0) + 1;
          if (OD.Kids && OD.Kids.on()) c.neglect = Math.min(c.neglect, Math.max(1, C.neglect.stopped * m - 1));   // v2.0 Little Farmers: crops only wait for water, they never wilt or die
          if (c.neglect >= C.neglect.dead * m) { pl.crop = null; died++; }
          else if (c.neglect >= C.neglect.wilted * m) wilting++;
        }
      }
      pl.wet = false; pl.wet2 = false;
    });
    // star mission "let no crop wilt": days in a row with crops and none wilting
    if (anyCrop) {
      s.stats.noWiltNow = (wilting || died) ? 0 : (s.stats.noWiltNow || 0) + 1;
      s.stats.noWiltBest = Math.max(s.stats.noWiltBest || 0, s.stats.noWiltNow);
    }
    return { died: died, wilting: wilting, stagesUp: stagesUp };
  };

  /* ---------------- a new day ---------------- */
  function rollSpecial(s) {
    var sid = OD.Season ? OD.Season.id(s) : 'winter';      // the seed of the day is always one that grows now
    var list = OD.CROP_ORDER.filter(function (c) { var d = OD.CROPS[c]; return !d.rare && !d.tree && (!OD.Season || OD.Season.inSeason(c, sid)); });
    if (!list.length) list = OD.CROP_ORDER.filter(function (c) { return !OD.CROPS[c].rare && !OD.CROPS[c].tree; });
    s.special = list[Math.floor(Math.random() * list.length)];
  }
  /* a free sand or grass tile in a place, for something to pick up */
  function freeSpot(areaId, s, y0, y1) {                          // y0..y1: only these rows (v4.3)
    var area = OD.Areas[areaId], T = OD.MapT;
    for (var tries = 0; tries < 80; tries++) {
      var x = 1 + Math.floor(Math.random() * 18), y = y1 ? y0 + Math.floor(Math.random() * (y1 - y0 + 1)) : 1 + Math.floor(Math.random() * 12);
      var t = area.get(x, y);
      if (t !== T.SAND && t !== T.GRASS) continue;
      if (areaId === 'path' && y === 7) continue;
      if (area.reachable && !area.reachable(x, y)) continue;      // v1.9.7: never behind a wall or inside a pen
      if (s.pickups.some(function (p) { return p.area === areaId && p.x === x && p.y === y; })) continue;
      return { x: x, y: y };
    }
    return null;
  }
  function rollPickups(s) {
    s.pickups = [];
    var seedList = ['mint', 'alfalfa', 'tomato'], sp, n, i;
    if (Math.random() <= C.pickupChance) {
      n = 1 + (Math.random() < 0.4 ? 1 : 0);
      for (i = 0; i < n; i++) {
        sp = freeSpot('path', s); if (!sp) break;
        s.pickups.push(Math.random() < 0.55 ? { area: 'path', x: sp.x, y: sp.y, kind: 'dates' } : { area: 'path', x: sp.x, y: sp.y, kind: 'seeds', seed: seedList[Math.floor(Math.random() * seedList.length)], n: 2 });
      }
    }
    // the Falaj valley: stone piles and fallen palm wood for repairs (once the land is open)
    if (s.journey && s.journey.unlocked.falaj) {
      for (i = 0; i < OD.FALAJ.stonePiles; i++) { sp = freeSpot('falaj', s); if (sp) s.pickups.push({ area: 'falaj', x: sp.x, y: sp.y, kind: 'stone', n: 2 }); }
      for (i = 0; i < OD.FALAJ.woodPiles; i++) { sp = freeSpot('falaj', s); if (sp) s.pickups.push({ area: 'falaj', x: sp.x, y: sp.y, kind: 'wood', n: 1 }); }
    }
    if (s.journey && s.journey.unlocked.terraces) for (i = 0; i < OD.TERRACES.stonePiles; i++) { sp = i ? freeSpot('terraces', s, 1, 22) : freeSpot('terraces', s, 15, 22); if (sp) s.pickups.push({ area: 'terraces', x: sp.x, y: sp.y, kind: 'stone', n: 2 }); }      // v4.3
  }
  Game.rollPickups = rollPickups;
  Game.newDay = function (reason) {
    var s = Game.state, news = [];
    var g = Game.growOvernight(s.weather);
    Game.lastGrew = g.stagesUp;
    if (g.died) news.push(['cropDied', { n: g.died }, 'warn']);
    if (g.wilting) news.push(['cropsWilting', { n: g.wilting }, 'warn']);
    news = news.concat(OD.Weather.night(s));
    Game.floodWord = OD.Terraces ? OD.Terraces.night(s) : '';            // v4.3: the trees grow, a flash flood
    if (OD.Ranch) news = news.concat(OD.Ranch.night(s));     // v1.7: wool and milk for cared-for animals
    OD.Camel.night(s);
    s.day += 1;
    s.minute = C.dayStartMinute;
    s.energy = reason === 'passout' ? C.passOutEnergy : Game.energyMax();
    s.foodEaten = 0;
    s.area = 'farm';
    OD.Weather.advance(s);
    OD.Weather.morning(s);
    if (OD.Terraces) OD.Terraces.morning(s);                       // v4.3: the rain tank fills
    OD.Camel.morning(s);
    if (s.day >= 4) {
      var weeds = 0;
      Game.eachPlot(s, function (p) { if (p.crop && !p.weed && Math.random() < C.weedChance) { p.weed = true; weeds++; } });
      if (weeds) news.push(['weedsGrew', { n: weeds }, '']);
    }
    rollPickups(s);
    if (OD.Ranch) OD.Ranch.morning(s);   // fronds under the palms, a cold fire pit
    rollSpecial(s);
    news = news.concat(OD.Oasis.newDayOrders(s));
    if (OD.Soil) news = news.concat(OD.Soil.morning(s));   // v4.2: a new season: rotate your crops
    if (OD.Shade) news = news.concat(OD.Shade.morning(s));  // v4.4: the misting jar; the shade house in summer
    if (OD.Stand) news = news.concat(OD.Stand.morning(s));  // v4.6: yesterday's last sales, today's board and visitors
    if (OD.Workshop) news = news.concat(OD.Workshop.morning(s));  // v4.7: goods that are ready
    if (OD.Fair) news = news.concat(OD.Fair.morning(s));  // v4.8: a fair you did not go to
    if (OD.Grow) news = news.concat(OD.Grow.morning(s));  // v5.0: what the neighbours built in the night
    OD.World.newDay(s);                  // the merchant, surprises (every 2-3 days), the lost goat
    return news;
  };
  Game.endDay = function (reason) {
    var s = Game.state;
    OD.UI.fadeSleep(function () {
      var news = Game.newDay(reason);
      Game.lateWarned = false; Game.stormWarned = false;
      Game.lastHour = Math.floor(s.minute / 60);
      OD.setArea('farm');
      Game.player.placeAt(OD.Areas.farm.spawn.x, OD.Areas.farm.spawn.y, 'down');
      OD.Input.clear();
      if (OD.Render.snapCamera) OD.Render.snapCamera();
      var ok = Game.save();
      OD.Audio.play('chime');
      if (Game.lastGrew) setTimeout(function () { OD.Audio.play('grow'); }, 600);     // crops reached a new stage
      if (reason === 'passout') OD.UI.toast('passedOut', null, 'warn');
      OD.UI.toast('goodMorning', { day: s.day }, 'good');
      OD.UI.toast(ok ? 'saved' : 'saveFailed', null, ok ? 'good' : 'warn');
      news.forEach(function (n) { OD.UI.toast(n[0], n[1], n[2]); });
      OD.UI.speak('saeed', Game.floodWord || OD.Weather.saying(s) + ' ' + OD.Oasis.morningHint(s));      // a flood is told by Saeed: of the toasts only the last one stays
      OD.Season.morning(s);                       // v1.5: "Spring has come" on the first day of a season
      OD.UI.refreshHotbar();
    });
  };

  /* ---------------- save / load (localStorage) ---------------- */
  /* saves the whole game into the current slot (see save.js for autosave and slots) */
  Game.save = function (reason) { return OD.Save.write(reason || 'sleep'); };
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function readPlot(p) {
    return { wet: !!p.wet, wet2: !!p.wet2, sand: !!p.sand, weed: !!p.weed, manured: !!p.manured,
      crop: p.crop ? { type: p.crop.type, growth: num(+p.crop.growth, 0), neglect: num(p.crop.neglect, 0), manured: !!p.crop.manured, harvested: !!p.crop.harvested, turnWatered: !!p.crop.turnWatered, pollinated: !!p.crop.pollinated, sown: num(p.crop.sown, -1), slow: !!p.crop.slow } : null };
  }
  /* Reads a save of any known version and upgrades it:
   *  v1 (1.0) and v2 (1.0.1): harvested crops go to the storehouse, coffee becomes mint tea,
   *  the camel arrives, part of the unused field becomes new land to clear, and the story
   *  is shown once. Money, seeds, plots, orders and restoration progress are kept.
   *  v1-v3 -> v4 (1.2): the big watering can becomes the "large watering can" tool level,
   *  XP is worked out from what you already did, the journey starts in The Little Farm
   *  (missions you already finished complete at once). */
  Game.fromSaveData = function (d) {
    if (!d || typeof d !== 'object' || !(d.version >= 1 && d.version <= OD.SAVE_VERSION)) return null;
    var old = d.version < 3, s = newState();
    s.debris = {}; s.plots = {};
    ['day', 'coins', 'energy', 'water', 'selected', 'foodEaten', 'restedDay', 'nextOrderId', 'manure', 'trough', 'xp'].forEach(function (k) { s[k] = num(d[k], s[k]); });
    if (d.version < 4) {
      s.tools.can = Math.min(1, Math.max(0, d.canLevel | 0));
      var st = d.stats || {};
      s.xp = num(st.harvested, 0) * OD.XP.harvest + num(st.orders, 0) * OD.XP.order;
    } else if (d.tools) ['hoe', 'can', 'bag'].forEach(function (k) { s.tools[k] = Math.min(OD.TOOLS[k].length - 1, Math.max(0, d.tools[k] | 0)); });
    if (d.materials) { s.materials.stone = num(d.materials.stone, 0); s.materials.wood = num(d.materials.wood, 0); }
    if (d.falaj && typeof d.falaj === 'object') {
      s.falaj = { repaired: {}, turnPlots: {}, introSeen: !!d.falaj.introSeen };
      Object.keys(d.falaj.repaired || {}).forEach(function (k) { if (OD.FALAJ.sections[k]) s.falaj.repaired[k] = true; });
      Object.keys(d.falaj.turnPlots || {}).forEach(function (k) { if (OD.FALAJ.plots[k]) s.falaj.turnPlots[k] = true; });
    }
    if (d.journey && typeof d.journey === 'object') {
      var j = d.journey, J = s.journey;
      J.land = OD.Chapters.landById(j.land) && !OD.Chapters.landById(j.land).soon ? j.land : 'little';
      ['unlocked', 'done', 'missions'].forEach(function (k) { Object.keys(j[k] || {}).forEach(function (m) { J[k][m] = !!j[k][m]; }); });
      J.unlocked.little = true;
      J.base = j.base && typeof j.base === 'object' ? j.base : J.base;
      J.trackerOpen = j.trackerOpen !== false; J.trackerAuto = !!j.trackerAuto;
      // v2.4: farms that finished the Falaj before the grove existed open it now
      if (J.done.falaj && !J.unlocked.grove) { J.unlocked.grove = true; J.base.grove = JSON.parse(JSON.stringify(d.stats || {})); if (J.land === 'falaj') J.land = 'grove'; }
      // v4.3: farms that finished the grove before the terraces existed
      if (J.done.grove && !J.unlocked.terraces) { J.unlocked.terraces = true; J.base.terraces = JSON.parse(JSON.stringify(d.stats || {})); if (J.land === 'grove') J.land = 'terraces'; }
      Object.keys(J.done).forEach(function (id) { if (J.done[id]) OD.Chapters.openSide({ journey: J, stats: d.stats }, id); });      // v4.0: the Coast, also for older farms
    }
    ['seeds', 'food', 'stats', 'bag', 'store'].forEach(function (k) {
      if (d[k]) Object.keys(s[k]).forEach(function (c) { s[k][c] = num(d[k][c], 0); });
    });
    if (old) {
      OD.CROP_ORDER.forEach(function (c) { s.bag[c] = 0; s.store[c] = num(d.produce && d.produce[c], 0); });
      s.store.alfalfa += C.startStore.alfalfa || 0;
      s.seeds.alfalfa += C.startSeeds.alfalfa || 0;
      if (d.food && d.food.coffee) s.food.mintTea += d.food.coffee;
    }
    if (d.plots) Object.keys(d.plots).forEach(function (k) {
      var p = d.plots[k];
      if (!p || (p.crop && !OD.CROPS[p.crop.type])) return;
      s.plots[k] = readPlot(p);
    });
    if (d.fields && d.fields.falaj) Object.keys(d.fields.falaj).forEach(function (k) {
      var p = d.fields.falaj[k];
      if (p && (!p.crop || OD.CROPS[p.crop.type])) s.fields.falaj[k] = readPlot(p);
    });
    if (old) wildField(s, 0.3);
    else if (d.debris) Object.keys(d.debris).forEach(function (k) { if (/^(rock|weed|sand)$/.test(d.debris[k])) s.debris[k] = d.debris[k]; });
    if (d.ditches) Object.keys(d.ditches).forEach(function (k) { s.ditches[k] = true; });
    if (Array.isArray(d.orders)) s.orders = d.orders.filter(function (o) { return o && OD.PEOPLE[o.who] && OD.CROPS[o.crop]; });
    else OD.Oasis.initOrders(s);
    s.orders.forEach(function (o) { if (o.id >= s.nextOrderId) s.nextOrderId = o.id + 1; });
    if (d.restore && typeof d.restore === 'object') s.restore = { given: d.restore.given || {}, done: d.restore.done || {} };
    if (d.camel && typeof d.camel === 'object') {
      var c = s.camel, dc = d.camel;
      c.name = typeof dc.name === 'string' && dc.name.trim() ? dc.name.trim().slice(0, 16) : C.camelName;
      ['hunger', 'hydration', 'happiness', 'affection', 'fedDay', 'petDay', 'lastPetDay', 'manure'].forEach(function (k) { c[k] = num(dc[k], c[k]); });
      if (dc.bags) OD.CROP_ORDER.forEach(function (k) { c.bags[k] = num(dc.bags[k], 0); });
      if (dc.saddle === 'gold') c.saddle = 'gold';
      // v5: where she stands (and whether you are riding her)
      if (d.version >= 5 && OD.Areas[dc.area] && (dc.area !== 'falaj' || s.journey.unlocked.falaj) && (dc.area !== 'grove' || s.journey.unlocked.grove) && (dc.area !== 'coast' || s.journey.unlocked.coast) && (dc.area !== 'terraces' || s.journey.unlocked.terraces) && isFinite(dc.x) && isFinite(dc.y)) {
        c.area = dc.area; c.x = Math.max(8, Math.min(OD.Areas[dc.area].w * TS - 8, +dc.x)); c.y = Math.max(8, Math.min(OD.Areas[dc.area].h * TS - 4, +dc.y));
        c.riding = !!dc.riding;
        if (/^(up|down|left|right)$/.test(dc.facing)) c.facing = dc.facing;
      }
    }
    if (OD.WEATHER[d.weather]) s.weather = d.weather === 'drought' ? 'hot' : d.weather;
    if (OD.WEATHER[d.forecast]) s.forecast = d.forecast === 'drought' ? 'hot' : d.forecast;
    if (Array.isArray(d.pickups)) s.pickups = d.pickups.filter(function (p) { return p && (p.kind === 'dates' || p.kind === 'stone' || p.kind === 'wood' || p.kind === 'frond' || (p.kind === 'seeds' && OD.CROPS[p.seed])); })
      .map(function (p) { p.area = p.area || 'path'; return p; });
    if (OD.CROPS[d.special]) s.special = d.special;
    if (d.settings) { s.settings = d.settings; OD.Audio.setAll(d.settings); }
    if (typeof d.farmerName === 'string' && d.farmerName.trim()) s.farmerName = OD.Safe ? OD.Safe.kindName(d.farmerName, C.farmerName, true) : OD.Kids ? OD.Kids.cleanName(d.farmerName, C.farmerName) : d.farmerName.trim().slice(0, 16);
    s.look = OD.Look ? (d.look ? OD.Look.clean(d.look) : OD.Look.saved()) : null;     // v1.6: older farms get the default look
    s.grove = OD.Grove ? OD.Grove.read(d.grove) : null;      // v2.4
    s.coast = OD.Coast ? OD.Coast.read(d.coast) : null;      // v4.0
    s.terraces = OD.Terraces ? OD.Terraces.read(d.terraces) : null;      // v4.3
    s.shade = OD.Shade ? OD.Shade.read(d.shade) : { lv: 0 };            // v4.4
    s.stand = OD.Stand ? OD.Stand.read(d.stand) : null;                 // v4.6 (older farms: no stand yet)
    s.workshop = OD.Workshop ? OD.Workshop.read(d.workshop) : null;      // v4.7 (older farms: no workshop yet)
    s.fair = OD.Fair ? OD.Fair.read(d.fair) : null;      // v4.8 (older farms: no ribbons yet)
    s.grow = OD.Grow ? OD.Grow.read(d.grow) : null;      // v5.0 (older farms: nothing built yet)
    if (OD.Beds) { s.beds = OD.Beds.read(d.beds); s.bedTips = OD.Beds.readTips(d.bedTips); if (!d.beds) OD.Beds.adopt(s); }      // v4.1 (older farms: no beds chosen yet)
    s.fest = OD.Fest ? OD.Fest.read(d.fest) : { done: {} };   // v2.6
    s.hadItems = {}; if (!d.hadItems) OD.HOTBAR.forEach(function (h) { s.hadItems[h.id] = true; });      // a farm from before 3.2 keeps its full bar
    if (d.hadItems && typeof d.hadItems === 'object') Object.keys(d.hadItems).forEach(function (k) { if (/^[a-zA-Z]{1,20}$/.test(k)) s.hadItems[k] = true; });   // v3.2
    s.calm = d.calm && typeof d.calm === 'object' ? { firstDay: !!d.calm.firstDay, said: { plant: !!(d.calm.said && d.calm.said.plant), water: !!(d.calm.said && d.calm.said.water) } } : null;   // v3.0
    if (OD.Critters) OD.Critters.read(s, d);                   // v2.7 hens and hives
    s.ranch = OD.Ranch.read(d.ranch);                 // v1.7: older farms get the starting ranch (2 sheep, 3 firewood)
    if (d.version < 7) wildField(s, 1, 15);           // v1.7: the new fields of the bigger farm start wild
    s.world = OD.World.read(d.world);     // saves before v1.4 start with fresh friendships and an empty album
    s.storySeen = old ? false : !!d.storySeen;
    s.camelNamed = old ? false : !!d.camelNamed;
    s.tipsOff = !!d.tipsOff || s.day > 1;
    s.minute = C.dayStartMinute;
    s.area = 'farm';
    // v5 saves keep the clock, the place and your spot; older saves start the morning on the farm
    if (d.version >= 5) {
      s.minute = Math.max(C.dayStartMinute, Math.min(C.passOutMinute - 1, num(d.minute, C.dayStartMinute)));
      var ar = OD.Areas[d.area] && (d.area !== 'falaj' || s.journey.unlocked.falaj) && (d.area !== 'grove' || s.journey.unlocked.grove) && (d.area !== 'coast' || s.journey.unlocked.coast) && (d.area !== 'terraces' || s.journey.unlocked.terraces) ? d.area : 'farm';
      s.area = ar;
      if (d.pos && isFinite(d.pos.x) && isFinite(d.pos.y) && (ar === d.area)) {
        s.resume = { area: ar, x: Math.max(4, Math.min(OD.Areas[ar].w * TS - 4, +d.pos.x)), y: Math.max(4, Math.min(OD.Areas[ar].h * TS - 2, +d.pos.y)),
          facing: /^(up|down|left|right)$/.test(d.pos.facing) ? d.pos.facing : 'down' };
      }
    }
    if (s.camel.riding && !s.resume) s.camel.riding = false;
    s.energy = Math.min(s.energy, Game.energyMax(s));
    s.water = Math.min(s.water, Game.capacity(s));
    // v1.5: seasons (older saves start again on Winter, day 1) and the single seed slot
    if (d.version >= 6) {
      s.calOffset = Math.round(Math.max(-1e6, Math.min(1e6, num(d.calOffset, 0)))) || 0;      // v4.8: a whole number of days (an edited save)
      if (OD.CROPS[d.seedType]) s.seedType = d.seedType;
    } else {
      s.calOffset = -(s.day - 1);
      var oldOrder = ['mint', 'tomato', 'watermelon', 'dates', 'okra', 'alfalfa'], sel = s.selected | 0;
      if (sel >= 3 && sel <= 8) { s.seedType = oldOrder[sel - 3]; s.selected = OD.SEED_SLOT; }
      else if (sel >= 9) s.selected = OD.SEED_SLOT + 1 + (sel - 9);
    }
    s.selected = Math.min(OD.HOTBAR.length - 1, Math.max(0, s.selected | 0));
    if (OD.Soil) s.soil = OD.Soil.read(d, s);               // v4.2 (needs the calendar above)
    s.upgradedFrom = d.version < OD.SAVE_VERSION ? d.version : 0;
    s.version = OD.SAVE_VERSION;
    return s;
  };
  /* reads a save slot (default: the current one) */
  Game.loadSaved = function (slot) {
    try {
      var n = slot || Game.slot, raw = OD.Save.get(OD.Save.key(n));
      if (!raw) return null;
      var d = JSON.parse(raw);
      // keep a copy of an older save before upgrading it
      if (d && d.version < OD.SAVE_VERSION) {
        var bk = C.backupKey + '.v' + d.version + (n > 1 ? '.slot' + n : '');
        if (Game.saveKey !== C.saveKey) bk += '.test';
        if (!OD.Save.get(bk)) OD.Save.set(bk, raw);
      }
      return Game.fromSaveData(d);
    } catch (e) { return null; }
  };

  /* ---------------- the souq ---------------- */
  Game.sell = function (type, n) {
    var s = Game.state;
    var got = Inv.takeCarried(s, type, Math.min(n, Inv.carried(s, type)));
    if (got <= 0) return 0;
    var p = got * OD.Season.sellPrice(type);       // a little more for crops sold out of their season
    s.coins += p; Game.stat('earned', p);
    return p;
  };
  /* the "Sell everything" button keeps camel feed (alfalfa); sell that on its own line */
  Game.sellAll = function () {
    var total = 0;
    OD.CROP_ORDER.forEach(function (c) { if (!OD.CROPS[c].feed) total += Game.sell(c, Inv.carried(Game.state, c)); });
    return total;
  };
  /* seed price after the seed-of-the-day discount and the farmer-level discount */
  Game.seedPrice = function (type) {
    var s = Game.state, p = OD.CROPS[type].seedPrice * OD.Season.seedFactor(type, s ? OD.Season.id(s) : 'winter');
    if (s && s.special === type) p = p * (1 - C.specialDiscount);
    if (s) p = p * (1 - OD.Level.bonus(s, 'seeds'));
    if (s && OD.World) p = p * (1 - OD.World.seedDiscount(s));     // Uncle Saeed's friendship (3 hearts)
    return Math.max(1, Math.round(p));
  };
  Game.buySeed = function (type, n) {
    var s = Game.state, def = OD.CROPS[type], cost = Game.seedPrice(type) * n;
    if (def.rare || s.coins < cost) return false;
    s.coins -= cost; s.seeds[type] += n;
    OD.UI.refreshHotbar();
    return true;
  };
  /* alfalfa feed bought at the souq goes into the bag (or the storehouse when the bag is full) */
  Game.buyFeed = function (n) {
    var s = Game.state, cost = OD.CROPS.alfalfa.buyPrice * n;
    if (s.coins < cost) return false;
    s.coins -= cost;
    var toBag = Math.min(n, Inv.bagFree(s));
    Inv.add(s.bag, 'alfalfa', toBag); Inv.add(s.store, 'alfalfa', n - toBag);
    return true;
  };
  Game.buyFood = function (id, n) {
    var s = Game.state, cost = OD.FOODS[id].price * n;
    if (s.coins < cost) return false;
    s.coins -= cost; s.food[id] += n;
    OD.UI.refreshHotbar();
    return true;
  };
  Game.buyCaravan = function (id) {
    var s = Game.state, g = OD.CARAVAN_GOODS[id];
    if (!g || !OD.Oasis.rashidHere(s) || s.coins < g.price) return false;
    if (g.gives.saddle && s.camel.saddle === g.gives.saddle) return false;
    s.coins -= g.price;
    if (g.gives.seeds) s.seeds[g.gives.seeds] += g.gives.n;
    if (g.gives.saddle) { s.camel.saddle = g.gives.saddle; s.camel.happiness = Math.min(100, s.camel.happiness + 15); }
    OD.UI.refreshHotbar();
    return true;
  };
  /* tools at Obaid's forge (see OD.TOOLS) */
  Game.buyTool = function (kind) {
    var ok = OD.Tools.buy(Game.state, kind);
    if (ok) OD.UI.refreshHotbar();
    return ok;
  };
  /* repair materials: palm wood at the souq, stones from Khalfan */
  Game.buyMaterial = function (kind, n) {
    var s = Game.state, price = kind === 'stone' ? OD.FALAJ.stonePrice : OD.FALAJ.woodPrice, cost = price * n;
    if (s.coins < cost) return false;
    s.coins -= cost; s.materials[kind] += n;
    return true;
  };

  /* ---------------- little effects ---------------- */
  Game.burst = function (tg, colors, n, vy) {
    for (var i = 0; i < n; i++) {
      Game.particles.push({
        x: tg.x * TS + 4 + Math.random() * 8, y: tg.y * TS + 6 + Math.random() * 6,
        vx: (Math.random() - 0.5) * 30, vy: (vy - Math.random()) * 25,
        life: 0.5 + Math.random() * 0.3, c: colors[i % colors.length]
      });
    }
  };
  Game.confetti = function () {
    var cols = ['#ffd25a', '#e0402a', '#2a8c8a', '#ffffff', '#d0457a', '#8fd14f'];
    for (var i = 0; i < 90; i++) {
      Game.particles.push({ x: (OD.Render.cam ? OD.Render.cam.x : 0) + Math.random() * OD.VIEW_W, y: -Math.random() * 40, vx: (Math.random() - 0.5) * 20, vy: 10 + Math.random() * 20,
        life: 2 + Math.random() * 1.5, c: cols[i % cols.length] });
    }
  };
  function floater(tg, text, color, icon) {
    Game.floaters.push({ x: tg.x * TS + 8, y: tg.y * TS, text: text, c: color, icon: icon, life: 1.1 });
  }
  function updateFx(dt) {
    Game.particles = Game.particles.filter(function (p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav !== undefined ? p.grav : 80) * dt; return p.life > 0; });
    Game.floaters = Game.floaters.filter(function (f) { f.life -= dt; f.y -= 14 * dt; return f.life > 0; });
  }
})(window.OD);
