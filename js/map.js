/* Oasis Days — the places (each 20 x 15 tiles) and walking between them.
 * Land 1 "The Little Farm": farm, path, village. Land 2 "The Falaj": the valley.
 * OD.Map is always the place you are in now; OD.Areas holds them all.
 *
 * Legend (all maps):
 *   # palm-frond fence   ^ sand dunes   B mud-brick wall   K rock cliff   E exit (walk off the edge)
 *   . sand / ground   , field (dig it)   " grass   r rock   P date palm   v shrub   s signpost
 *   ~ water   _ dry falaj (cleared by goal 1)   = footbridge   O the mother spring
 *   T tent (2x2)   H storehouse (2x2)   C camel shelter (3x2)   W water trough   F feed trough
 *   G ghaf tree (rest)   S souq stall (3x2)   h Uncle Saeed's house (3x2)   k Hessa's stand (2x1)
 *   c caravan rug   D task board   X tool box   f Obaid's forge (2x1)   w stone well   o clay pots
 * Only in the Falaj valley:
 *   Q the falaj keeper's water house (3x2)   J water-turn board
 *   1 2 3 4  broken falaj sections (repair them)   a b c d  field plots A B C D */
(function (OD) {
  'use strict';

  var LAYOUTS = {
    // v1.7: the farm is 32 x 24 tiles. The old farm (20 x 15) is unchanged in the top-left
    // corner; new fields lie below it, the animal area (sheep pen, barn yard) to the right.
    //   Y fire pit   n animal fence   g gate   q animal feed trough   u animal water trough
    //   j produce basket (wool / milk). v1.9.6: the troughs and the basket sit ON the fence line, reachable from outside
    //   + the compost pit (2x1, v4.2)   A the barn (hadheera, 4x3; a building site until it is built)
    //   m the shade house post (v4.4)   x the farm stand post (v4.6)   y the workshop post (v4.7)   b the family house post (v5.2)
    farm: [
      '################################',
      '#P.TT.D..""""HHCCC....""...P..P#',
      '#..TT..b."~~"HHCCC.....""......#',
      '#Xo...Y.."~~".FW..++.P..UU...".#',
      '#P......."~~"..........""....P.#',
      '#___=__~~~~~~~~=___........y.x.#',
      '#"................"............E',
      '#.,,,,,,,,,,,,,,,,s#.nqungnjnns#',
      '#.,,,,,,,,,,,,,,,,.#.n.......n.#',
      '#.,,,,,,,,,,,,,,,,.#.n.......n.#',
      '#.,,,,,,,,,,,,,,,,.#.n.......n.#',
      '#.,,,,,,,,,,,,,,,,.#.nnnnnnnnn.#',
      '#.,,,,,,,,,,,,,,,,.#...........#',
      '#P..""r..v....""..P#.nqungnjnnn#',
      '##########..########.n....AAAAn#',
      '#P......."".......m..n....AAAAn#',
      '#.,,,,,,,,,,,,,,,,...n....AAAAn#',
      '#.,,,,,,,,,,,,,,,,...n........n#',
      '#.,,,,,,,,,,,,,,,,...n........n#',
      '#.,,,,,,,,,,,,,,,,...n........n#',
      '#.,,,,,,,,,,,,,,,,...n........n#',
      '#.,,,,,,,,,,,,,,,,...nnnnnnnnnn#',
      '#P..""....v..""...P...."".P....#',
      '################################'
    ],
    path: [
      '^^^^^^^^^^E^^^^^^^^^',
      '^^..P....s.""..P..^^',
      '^.......G..""......^',
      '^..P...............^',
      '^......."".....r...^',
      '^.....P.........P..^',
      '^.s.............s..^',
      'E..................E',
      '^..................^',
      '^..r.."".v.....""..^',
      '^OOO...............^',
      '^OOO~~~~~~=~~~~~~~~^',
      '^OOO..""...P....r..^',
      '^^^^^......s...^^^^^',
      '^^^^^^^^^^E^^^^^^^^^'
    ],
    village: [
      'BBBBBBBBBBBBBBBBBBBB',
      'B.hhh.....SSS.....PB',
      'B.hhho....SSS......B',
      'B..................B',
      'B.....kk...........B',
      'B..............ff..B',
      'B.s................B',
      'E..................B',
      'B..................B',
      'B..........cccc....B',
      'B..P..w....cccc..P.B',
      'B..................B',
      'B.v.P...........v..B',
      'B...............P..B',
      'BBBBBBBBBBBBBBBBBBBB'
    ],
    falaj: [
      'KKKKKKKKK~~KKKKEKKKK',
      'KKr..P...~~..v..P.KK',
      'K.QQQ.J..~~...G...rK',
      'K.QQQo...~~.......PK',
      'K........~~...w....K',
      'K.22=2211111133=33.K',
      'K.bbbbb4aaaaaccccc.K',
      'K.bbbbb4aaaaaccccc.K',
      'K......4..........vK',
      'K.v....4...r.......K',
      'K...dddddd.........K',
      'K...dddddd....P....K',
      'K.P.............P..K',
      'KK.......s........KK',
      'KKKKKKKKKKEKKKKKKKKK'
    ],
    /* v2.4 Land 3: the old Palm Grove, north of the Falaj valley (L = an old palm to bring back, Z = the date press) */
    grove: [
      'KKKKKKKKKKKKKKKEKKKKKKKK',
      'KP.."."".v.......s""."PK',
      'K.""."""....v."".""..""K',
      'K..""""."......""....".K',
      'K".."........."........K',
      'K".L"..L"".L...L...L"..K',
      'K"".......".."...."..""K',
      'K......................K',
      'K....".."..............K',
      'K..L...L"".L...L...L.".K',
      'K......................K',
      'K......................K',
      'K""...".".ii"."."w.Z...K',
      'K.~~=~~~~............."K',
      'KKG....".v"......s"."P"K',
      'KKKKKKKKKKKKKKKEKKKKKKKK'
    ],
    /* v4.0 Land 5: the Coast, south of the Oasis Path. z sea   d jetty   D the dhow   h palm-frond hut   m the pearl
       merchant's awning   n fishing nets   b a small boat   c Captain Bu Khalid   M Bu Saif (letters of this map only) */
    coast: [
      '^^^^^^^^^^^^E^^^^^^^^^^^^^^^',
      '^^..P......s...""....P....^^',
      '^..hhh...............mmm...^',
      '^..hhh....""....P....mmm...^',
      '^......................M...^',
      '^.P.........."......""...P.^',
      '^.nn...................v...^',
      '^..................."".....^',
      '^.......bbbc..P.........P..^',
      '^..........................^',
      'zzzzzzzzzzzzddzzzzzzzzzzzzzz',
      'zzzzzzzzzzzzddzzzzzzzzzzzzzz',
      'zzzzzzzzzzzzddDDDDDDDDDzzzzz',
      'zzzzzzzzzzzzddDDDDDDDDDzzzzz',
      'zzzzzzzzzzzzzzzzzzzzzzzzzzzz',
      'zzzzzzzzzzzzzzzzzzzzzzzzzzzz',
      'zzzzzzzzzzzzzzzzzzzzzzzzzzzz',
      'zzzzzzzzzzzzzzzzzzzzzzzzzzzz'
    ],
    /* v4.3 Land 4: the Mountain Terraces, north of the Palm Grove. T the rain tank   V its gate   t a tree pit   1-4 the
       dry-stone walls   S stone stairs   a the wadi   b c d its boulders   H log hives   x the lookout   h stone house
       u Umm Suhail   j juniper (letters of this map only) */
    terraces: [
      'KKKKKKKKKKKKKKKKKKKKKaaKKK',
      'KTTTT..H.H.j.....x...aavKK',
      'KTTTT..."......."....aa.KK',
      'KV......"............aarKK',
      'K..t."..t....t."..t..aa.KK',
      'K..".........."......bb.KK',
      'K44444444444SS4444444aa.KK',
      'K......"........."...aa.KK',
      'K..t....t."..t....t..aavKK',
      'K."..........."......aa.KK',
      'K3333SS33333333333333aa.KK',
      'K........"...........cc.KK',
      'K..t."..t....t..".t..aarKK',
      'K...........".....".jaa.KK',
      'K222222222222222SS222aa.KK',
      'K...."..........."...aa.KK',
      'K..t....t."..t....t..aa.KK',
      'K.".............."...dd.KK',
      'K111111111SS111111111aa.KK',
      'K..hhh....".......j..aavKK',
      'K..hhh.u......."G....aa.KK',
      'Kj....."......"......aarKK',
      'Kv..v........s....."vaa.KK',
      'KKKKKKKKKKKKKKEKKKKKKaaKKK'
    ]
  };

  Object.keys(OD.DESERT.maps).forEach(function (id) { LAYOUTS[id] = OD.DESERT.maps[id]; });      // v5.4 the desert trips (data-desert.js)

  var T = { SAND: 0, FIELD: 1, GRASS: 2, FENCE: 3, WATER: 4, BRIDGE: 5, ROCK: 6, PALM: 7, TENT: 8, STALL: 9, DRY: 10,
    GHAF: 11, STORE: 12, SHELTER: 13, TROUGH: 14, SIGN: 15, EXIT: 16, DUNE: 17, WALL: 18, HOUSE: 19, TEA: 20, RUG: 21, SPRING: 22,
    BOARD: 23, TOOLBOX: 24, FEEDER: 25, CLIFF: 26, SHRUB: 27, WELL: 28, POTS: 29, FORGE: 30, KEEPER: 31, TURNS: 32, BROKEN: 33,
    PEN: 34, GATE: 35, AFEED: 36, AWATER: 37, BARN: 38, FIREPIT: 39, BASKET: 40, OLDPALM: 41, PRESS: 42, COOP: 43, HIVE: 44,
    SEA: 45, JETTY: 46, DHOW: 47, HUT: 48, PEARLS: 49, CAPTAIN: 50, PEARLMAN: 51, BOAT: 52, NETS: 53, COMPOST: 54,
    RAINTANK: 55, SLUICE: 56, PIT: 57, STONEWALL: 58, STEPS: 59, WADI: 60, BOULDER: 61, LOGHIVE: 62, LOOKOUT: 63, STONEHOUSE: 64, SUHAIL: 65, JUNIPER: 66, SHADEPOST: 67, STANDPOST: 68, WORKPOST: 69, FAMILYPOST: 70, OLDWELL: 71, CAMP: 72, RUIN: 73 };     // v1.7: animals and the campfire; v1.9.6 the produce basket on the fence
  var CHAR = { '.': T.SAND, ',': T.FIELD, '"': T.GRASS, '#': T.FENCE, '~': T.WATER, '=': T.BRIDGE, 'r': T.ROCK, 'P': T.PALM,
    'T': T.TENT, 'S': T.STALL, '_': T.DRY, 'G': T.GHAF, 'H': T.STORE, 'C': T.SHELTER, 'W': T.TROUGH, 's': T.SIGN, 'E': T.EXIT,
    '^': T.DUNE, 'B': T.WALL, 'h': T.HOUSE, 'k': T.TEA, 'c': T.RUG, 'O': T.SPRING,
    'D': T.BOARD, 'X': T.TOOLBOX, 'F': T.FEEDER, 'K': T.CLIFF, 'v': T.SHRUB, 'w': T.WELL, 'o': T.POTS, 'f': T.FORGE,
    'Q': T.KEEPER, 'J': T.TURNS, 'n': T.PEN, 'g': T.GATE, 'q': T.AFEED, 'u': T.AWATER, 'A': T.BARN, 'Y': T.FIREPIT, 'j': T.BASKET, 'L': T.OLDPALM, 'Z': T.PRESS, 'U': T.COOP, 'i': T.HIVE, '+': T.COMPOST };
  /* letters that mean something else in one map only */
  var AREA_CHAR = {
    farm: { m: { t: T.SHADEPOST }, x: { t: T.STANDPOST }, y: { t: T.WORKPOST }, b: { t: T.FAMILYPOST } },      // v4.4 the shade house post, v4.6 the farm stand post, v4.7 the workshop post, v5.2 the family house post
    falaj: { a: { t: T.FIELD, plot: 'A' }, b: { t: T.FIELD, plot: 'B' }, c: { t: T.FIELD, plot: 'C' }, d: { t: T.FIELD, plot: 'D' },
      1: { t: T.BROKEN, section: 's1' }, 2: { t: T.BROKEN, section: 's2' }, 3: { t: T.BROKEN, section: 's3' }, 4: { t: T.BROKEN, section: 's4' } },
    coast: { z: { t: T.SEA }, d: { t: T.JETTY }, D: { t: T.DHOW }, h: { t: T.HUT }, m: { t: T.PEARLS }, c: { t: T.CAPTAIN }, M: { t: T.PEARLMAN }, b: { t: T.BOAT }, n: { t: T.NETS } },
    terraces: { T: { t: T.RAINTANK }, V: { t: T.SLUICE }, t: { t: T.PIT }, S: { t: T.STEPS }, a: { t: T.WADI }, H: { t: T.LOGHIVE }, x: { t: T.LOOKOUT }, h: { t: T.STONEHOUSE }, u: { t: T.SUHAIL }, j: { t: T.JUNIPER },
      1: { t: T.STONEWALL, section: 'w1' }, 2: { t: T.STONEWALL, section: 'w2' }, 3: { t: T.STONEWALL, section: 'w3' }, 4: { t: T.STONEWALL, section: 'w4' },
      b: { t: T.BOULDER, section: 'b1' }, c: { t: T.BOULDER, section: 'b2' }, d: { t: T.BOULDER, section: 'b3' } }
  };
  OD.DESERT.order.forEach(function (id) { AREA_CHAR[id] = { W: { t: T.OLDWELL }, c: { t: T.CAMP }, b: { t: T.RUIN } }; });      // v5.4
  var SOLID = {};
  [T.FENCE, T.WATER, T.ROCK, T.PALM, T.TENT, T.STALL, T.DRY, T.GHAF, T.STORE, T.SHELTER, T.TROUGH, T.SIGN, T.DUNE, T.WALL,
    T.HOUSE, T.TEA, T.SPRING, T.BOARD, T.TOOLBOX, T.FEEDER, T.CLIFF, T.SHRUB, T.WELL, T.POTS, T.FORGE, T.KEEPER, T.TURNS, T.BROKEN,
    T.PEN, T.AFEED, T.AWATER, T.BARN, T.FIREPIT, T.BASKET, T.OLDPALM, T.PRESS, T.COOP, T.HIVE, T.COMPOST,
    T.SEA, T.DHOW, T.HUT, T.PEARLS, T.CAPTAIN, T.PEARLMAN, T.BOAT, T.NETS,
    T.RAINTANK, T.SLUICE, T.PIT, T.STONEWALL, T.WADI, T.BOULDER, T.LOGHIVE, T.LOOKOUT, T.STONEHOUSE, T.SUHAIL, T.JUNIPER, T.SHADEPOST, T.STANDPOST, T.WORKPOST, T.FAMILYPOST, T.OLDWELL, T.CAMP, T.RUIN].forEach(function (t) { SOLID[t] = true; });
  /* big things drawn as one picture: tile type -> size in tiles */
  var BIG = {};
  BIG[T.TENT] = [2, 2]; BIG[T.STALL] = [3, 2]; BIG[T.STORE] = [2, 2]; BIG[T.SHELTER] = [3, 2]; BIG[T.HOUSE] = [3, 2]; BIG[T.TEA] = [2, 1];
  BIG[T.FORGE] = [2, 1]; BIG[T.KEEPER] = [3, 2]; BIG[T.BARN] = [4, 3];
  BIG[T.DHOW] = [9, 2]; BIG[T.HUT] = [3, 2]; BIG[T.PEARLS] = [3, 2]; BIG[T.BOAT] = [3, 1]; BIG[T.NETS] = [2, 1];      // drawn by coast.js
  BIG[T.RAINTANK] = [4, 2]; BIG[T.STONEHOUSE] = [3, 2];      // drawn by terraces.js
  BIG[T.OLDWELL] = [2, 2];      // drawn by desert.js
  var SMALL = {};    // one-tile decorations drawn as sprites
  [T.SHRUB, T.WELL, T.POTS, T.TURNS].forEach(function (t) { SMALL[t] = true; });

  function Area(id, rows) {
    var self = this, extra = AREA_CHAR[id] || {};
    this.id = id;
    this.w = rows[0].length; this.h = rows.length;          // v1.7: places can be bigger than the screen
    this.afeed = []; this.awater = []; this.pens = [];
    this.name = OD.PLACES[id].name;
    this.tiles = []; this.plotOf = {}; this.sectionOf = {};
    this.palms = []; this.oldPalms = []; this.signs = []; this.dry = []; this.objects = []; this.decor = []; this.exits = {};
    this.ghaf = null; this.tent = null; this.stall = null; this.store = null; this.shelter = null; this.trough = null; this.spring = null; this.rug = null;
    var seen = {};
    for (var y = 0; y < this.h; y++) {
      for (var x = 0; x < this.w; x++) {
        var ch = rows[y].charAt(x), i = y * this.w + x, tt;
        if (extra[ch]) {
          tt = extra[ch].t;
          if (extra[ch].plot) this.plotOf[i] = extra[ch].plot;
          if (extra[ch].section) this.sectionOf[i] = extra[ch].section;
        } else tt = CHAR[ch];
        if (tt === undefined) tt = T.SAND;
        this.tiles.push(tt);
        if (tt === T.PALM) this.palms.push({ x: x, y: y });
        if (tt === T.OLDPALM) this.oldPalms.push({ x: x, y: y });            // v2.4 the grove
        if (tt === T.PRESS) this.press = { x: x, y: y };
        if (tt === T.SIGN) this.signs.push({ x: x, y: y });
        if (tt === T.DRY) this.dry.push({ x: x, y: y });
        if (tt === T.GHAF) this.ghaf = { x: x, y: y };
        if (tt === T.TROUGH) this.trough = { x: x, y: y };
        if (tt === T.FEEDER) this.feeder = { x: x, y: y };
        if (tt === T.BOARD) this.board = { x: x, y: y };
        if (tt === T.TOOLBOX) this.toolbox = { x: x, y: y };
        if (tt === T.COMPOST && !this.compost) this.compost = { x: x, y: y };      // v4.2 the compost pit (2x1)
        if (tt === T.FIREPIT) this.firepit = { x: x, y: y };
        if (tt === T.AFEED) this.afeed.push({ x: x, y: y });
        if (tt === T.AWATER) this.awater.push({ x: x, y: y });
        if (SMALL[tt]) this.decor.push({ t: tt, x: x, y: y });
        if (tt === T.SPRING && !this.spring) this.spring = { x: x, y: y, w: 3, h: 3 };
        if (tt === T.RUG && !this.rug) this.rug = { x: x, y: y, w: 4, h: 2 };
        if (tt === T.EXIT) this.exits[this.sideOf(x, y)] = { x: x, y: y };
        if (BIG[tt] && !seen[tt]) {
          seen[tt] = true;
          var o = { t: tt, x: x, y: y, w: BIG[tt][0], h: BIG[tt][1] };
          this.objects.push(o);
          if (tt === T.TENT) this.tent = o;
          if (tt === T.STALL) this.stall = o;
          if (tt === T.STORE) this.store = o;
          if (tt === T.SHELTER) this.shelter = o;
          if (tt === T.KEEPER) this.keeper = o;
          if (tt === T.BARN) this.barn = o;
        }
      }
    }
    var centre = 20 / 2 - 0.5;          // (the falaj channel of the old farm)
    this.dry.sort(function (a, b) { return Math.abs(a.x - centre) - Math.abs(b.x - centre); });
    this.dryIndex = {};
    this.dry.forEach(function (d, i) { self.dryIndex[d.y * self.w + d.x] = i; });
    this.flow = 0;
    this.lanterns = [];
    if (this.tent) this.lanterns.push({ x: this.tent.x * 16 + 25, y: this.tent.y * 16 + 19 });
    if (this.stall) this.lanterns.push({ x: this.stall.x * 16 + 6, y: this.stall.y * 16 + 12 });
    if (this.shelter) this.lanterns.push({ x: this.shelter.x * 16 + 24, y: this.shelter.y * 16 + 10 });
    if (this.keeper) this.lanterns.push({ x: this.keeper.x * 16 + 40, y: this.keeper.y * 16 + 14 });
    this.npcSpots = {};
  }
  Area.prototype.sideOf = function (x, y) { return x === 0 ? 'west' : (x === this.w - 1 ? 'east' : (y === 0 ? 'north' : 'south')); };
  Area.prototype.inside = function (x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; };
  /* the tile type right now: dry channel turns to water after goal 1; broken falaj
   * sections turn to water once repaired */
  Area.prototype.get = function (x, y) {
    if (!this.inside(x, y)) return T.FENCE;
    var i = y * this.w + x, t = this.tiles[i];
    if (t === T.DRY && this.dryIndex[i] < this.flow) return T.WATER;
    if (t === T.BROKEN) { var st = OD.Game && OD.Game.state; if (st && st.falaj && st.falaj.repaired[this.sectionOf[i]]) return T.WATER; }
    if (t === T.BOULDER) { var sb = OD.Game && OD.Game.state; if (sb && sb.terraces && sb.terraces.boulders[this.sectionOf[i]]) return T.WADI; }      // v4.3
    return t;
  };
  Area.prototype.exitSide = function (x, y) { return this.sideOf(x, y); };
  /* an exit can be locked (the valley road before Land 2 opens) */
  Area.prototype.exitLocked = function (side) { var e = this.exits[side]; return !!(e && e.lock && e.lock()); };
  Area.prototype.solid = function (x, y) {
    var t = this.get(x, y);
    if (t === T.EXIT && this.exitLocked(this.sideOf(x, y))) return true;
    return !!SOLID[t];
  };
  /* v1.9.7: can the farmer walk to this tile? (flood fill from the exits of the place, over tiles that
     are not solid right now: pens, the barn yard, tiles behind walls are not reachable). Used so that
     pickups, fronds and the lost goat never appear where nobody can get them. */
  Area.prototype.reachable = function (x, y) {
    if (!this.inside(x, y) || this.solid(x, y)) return false;
    var W = this.w, H = this.h, seen = new Uint8Array(W * H), todo = [], self = this;
    Object.keys(this.exits).forEach(function (k) { var e = self.exits[k]; if (e) { seen[e.y * W + e.x] = 1; todo.push(e.x, e.y); } });
    if (!todo.length) return true;
    while (todo.length) {
      var cy = todo.pop(), cx = todo.pop();
      if (cx === x && cy === y) return true;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = cx + d[0], ny = cy + d[1];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen[ny * W + nx] || self.solid(nx, ny)) return;
        seen[ny * W + nx] = 1; todo.push(nx, ny);
      });
    }
    return false;
  };
  Area.prototype.isWater = function (x, y) { var t = this.get(x, y); return t === T.WATER || t === T.SPRING; };
  Area.prototype.wet = function (x, y) { var t = this.get(x, y); return t === T.WATER || t === T.SPRING || t === T.BRIDGE && this.bridgeWet(x, y); };
  Area.prototype.bridgeWet = function (x, y) {
    var l = this.get(x - 1, y), r = this.get(x + 1, y);
    return l === T.WATER || r === T.WATER;
  };
  Area.prototype.channel = function (x, y) { var t = this.get(x, y); return t === T.WATER || t === T.BRIDGE || t === T.DRY || t === T.BROKEN; };
  Area.prototype.setFlow = function (n) { this.flow = Math.max(0, Math.min(this.dry.length, n)); };
  Area.prototype.plotAt = function (x, y) { return this.inside(x, y) ? this.plotOf[y * this.w + x] || null : null; };
  Area.prototype.sectionAt = function (x, y) { return this.inside(x, y) ? this.sectionOf[y * this.w + x] || null : null; };
  /* every tile of a plot or section */
  Area.prototype.tilesOf = function (kind, id) {
    var map = kind === 'plot' ? this.plotOf : this.sectionOf, out = [], W = this.w;
    Object.keys(map).forEach(function (i) { if (map[i] === id) out.push({ x: i % W, y: Math.floor(i / W) }); });
    return out;
  };
  /* a sand tile you may dig a drainage ditch in: next to the field */
  Area.prototype.ditchable = function (x, y) {
    if (this.id !== 'farm') return false;
    if (this.get(x, y) !== T.SAND && this.get(x, y) !== T.GRASS) return false;
    return this.get(x + 1, y) === T.FIELD || this.get(x - 1, y) === T.FIELD || this.get(x, y + 1) === T.FIELD || this.get(x, y - 1) === T.FIELD;
  };

  var Areas = OD.Areas = {};
  Object.keys(LAYOUTS).forEach(function (id) {
    var a = Areas[id] = new Area(id, LAYOUTS[id]);
    // bind, so drawing code can keep a shortcut like  var W = OD.Map.wet;  W(x, y)
    ['inside', 'get', 'solid', 'isWater', 'wet', 'bridgeWet', 'channel', 'setFlow', 'ditchable', 'plotAt', 'sectionAt', 'exitSide', 'exitLocked'].forEach(function (m) { a[m] = Area.prototype[m].bind(a); });
  });
  Areas.farm.exits.east.to = 'path';
  Areas.path.exits.west.to = 'farm';
  Areas.path.exits.east.to = 'village';
  Areas.path.exits.north.to = 'falaj';
  Areas.path.exits.north.lock = function () { return !OD.Chapters.unlocked('falaj'); };   // fallen rocks until Land 1 is done
  Areas.village.exits.west.to = 'path';
  Areas.falaj.exits.south.to = 'path';
  Areas.falaj.exits.north.to = 'grove';                                                   // v2.4 Land 3
  Areas.falaj.exits.north.lock = function () { return !OD.Chapters.unlocked('grove'); };
  Areas.grove.exits.south.to = 'falaj';
  Areas.falaj.exits.north.lockText = 'groveRoad';
  Areas.grove.exits.north.to = 'terraces';                                                // v4.3 Land 4
  Areas.grove.exits.north.lock = function () { return !OD.Chapters.unlocked('terraces'); };
  Areas.grove.exits.north.lockText = 'mountainRoad';
  Areas.terraces.exits.south.to = 'grove';
  Areas.path.exits.south.to = 'coast';                                                    // v4.0 Land 5
  Areas.path.exits.south.lock = function () { return !OD.Chapters.unlocked('coast'); };
  Areas.path.exits.south.lockText = 'coastRoad';
  Areas.coast.exits.north.to = 'path';
  Areas.coast.seaRow = 10;
  OD.DESERT.order.forEach(function (id) { Areas[id].exits.south.to = 'path'; Areas[id].mood = 'farm'; Areas[id].desert = true; });      // v5.4: the way home (you ride out from the trail post)
  Areas.farm.spawn = { x: Areas.farm.tent.x + 1, y: Areas.farm.tent.y + 2 };      // wake up below the tent door
  Areas.farm.camelHome = { x: Areas.farm.shelter.x + 1, y: Areas.farm.shelter.y + 2 };  // in front of her shelter
  Areas.farm.manureSpot = { x: Areas.farm.shelter.x + 2, y: Areas.farm.shelter.y + 2 };
  Areas.village.npcSpots = { hessa: { x: 8, y: 4 }, rashid: { x: 12, y: 8 }, obaid: { x: 17, y: 5 } };
  Areas.falaj.npcSpots = { khalfan: { x: 6, y: 4 } };
  Areas.farm.signText = { '18,7': 'signPath', '30,7': 'signAnimals' };
  Areas.farm.sheepPen = { x0: 22, y0: 8, x1: 28, y1: 10, gate: { x: 25, y: 7 } };          // v1.7 (inside the fence)
  Areas.farm.barnYard = { x0: 22, y0: 14, x1: 29, y1: 20, gate: { x: 25, y: 13 } };
  Areas.farm.fireSeats = [{ x: 6, y: 2 }, { x: 5, y: 3 }, { x: 7, y: 3 }, { x: 5, y: 4 }, { x: 7, y: 4 }];
  Areas.path.signText = { '2,6': 'signFarm', '16,6': 'signVillage', '9,1': 'signFalaj', '11,13': 'signCoast' };
  Areas.village.signText = { '2,6': 'signPath' };
  Areas.falaj.signText = { '9,13': 'signPath' };
  Areas.grove.signText = { '17,14': 'signFalajSouth', '17,1': 'signTerraces' };
  Areas.terraces.signText = { '13,22': 'signTerracesSouth' }; Areas.terraces.mood = 'mountain';
  Areas.coast.signText = { '11,1': 'signCoastNorth' }; Areas.coast.mood = 'coast';
  Areas.farm.mood = 'farm'; Areas.path.mood = 'farm'; Areas.village.mood = 'village'; Areas.falaj.mood = 'valley'; Areas.grove.mood = 'farm';

  OD.MapT = T;
  Object.keys(Areas).forEach(function (id) { Areas[id].T = T; });
  OD.Map = Areas.farm;
  OD.setArea = function (id) { OD.Map = Areas[id]; };
})(window.OD);
