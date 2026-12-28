/* Oasis Days — game data: every number that shapes play, the crops, food, the
 * people of the oasis, the restoration goals and all text shown on screen.
 * Balance changes go in this file (and in MECHANICS.md / mechanics.json).
 * See HOW_TO_EDIT.txt for a beginner's guide. */
window.OD = window.OD || {};
(function (OD) {
  'use strict';

  OD.VERSION = '5.0.3 "The Village Grows"';
  OD.SAVE_VERSION = 7;     // v1.7: the ranch (animals, barn, campfire) and the bigger farm     // saves from 1.0 (v1) up to 1.4 (v5) are backed up and upgraded when loaded
                           // v6 adds the season calendar (older saves start on Winter, day 1) and the single seed slot
                           // v5 keeps the clock time, the place and where you and the camel stand

  OD.TILE = 16;            // pixels per tile (pixel-art scale)
  OD.MAP_W = 20;           // tiles
  OD.MAP_H = 15;           // tiles
  OD.BASE_VIEW_W = OD.TILE * OD.MAP_W;   // 320 px, shown 3x = 960
  /* v1.9.5 "True Scale": on wide screens the game shows MORE tiles instead of stretching (20 to 26
     tiles across, decided when the page opens; every world pixel stays 3 stage pixels, crisp) */
  /* v2.3 "Full Screen": the view is as wide as the window's shape (world px, shown 3x), so the game fills
     the whole page with no side bars: 320 px (4:3 and narrower) up to 640 px (very wide screens) */
  OD.VIEW_MAX_W = OD.TILE * 60;
  OD.viewWFor = function (w, h) {
    if (!(w > 0 && h > 0) || h > w) return OD.BASE_VIEW_W;
    return Math.max(OD.BASE_VIEW_W, Math.min(OD.VIEW_MAX_W, Math.round((w / h) * 800 / 3)));
  };
  OD.viewTilesFor = function (w, h) { return Math.floor(OD.viewWFor(w, h) / OD.TILE); };
  OD.VIEW_W = OD.viewWFor(window.innerWidth || 960, window.innerHeight || 800);
  OD.VIEW_TILES_W = Math.floor(OD.VIEW_W / OD.TILE);
  OD.viewResize = [];                       // functions called when the view changes size (life.js, sky.js keep W and H)
  OD.VIEW_H = OD.TILE * OD.MAP_H;   // 240 px, shown 3x = 720
  OD.RES = 2;              // the canvas has 2x the pixels of the world, for fine half-pixel detail
  OD.PALM_TRUNK = 46; OD.PALM_S = 0.85;   // v1.9.5: date palms on the map are 2 tiles wide and about 4.5 tiles tall

  OD.CONFIG = {
    walkSpeed: 4,                 // tiles per second
    energyMax: 100,
    energyCost: { hoe: 4, water: 2, plant: 1, harvest: 1, clearRock: 5, clearWeeds: 2, clearSand: 2,
      manure: 1, pullWeed: 2, ditch: 5 },   // free: feed camel, collect manure, load, ride, walk
    passOutEnergy: 50,            // energy after falling asleep outside
    dayStartMinute: 6 * 60,       // 06:00
    passOutMinute: 26 * 60,       // 02:00 next morning
    gameMinutesPerSecond: 2,      // 1 real second = 2 game minutes (a day lasts 10 real minutes)
    canCapacity: [10, 30],        // watering can: basic, big
    canUpgradePrice: 250,
    startCoins: 60,
    startSeeds: { mint: 6, tomato: 3, cucumber: 3, alfalfa: 6 },   // any crop not listed starts at 0
    foodPerDay: 3,                // snacks you can eat in one day
    ghafRestEnergy: 20,           // resting under the ghaf tree, once per day
    ghafRestMinutes: 60,          // ...and it takes an hour
    maxOrders: 3,                 // orders on the souq board at one time
    /* travel and carrying */
    travelMinutes: { walk: 30, ride: 15 },   // game minutes added for each trip between two places
    exitCooldown: 1.0,            // seconds after arriving before an exit works again
    bagCapacity: 15,              // items you can carry on foot
    startStore: { alfalfa: 5 },   // alfalfa feed waiting in the storehouse at the start
    /* the camel */
    camelName: 'Mezyona',
    farmerName: 'Farmer',         // used when no name is typed (and for saves made before v1.3)
    camelStart: { hunger: 80, hydration: 80, happiness: 70, affection: 1 },
    camelHungerLoss: 40,          // each night she was not fed (fed = hunger back to 100)
    camelThirstLoss: 40,          // each night the trough had too little water
    camelDrink: 4,                // trough water she drinks each night
    troughCapacity: 10,
    camelMood: { fed: 5, hungry: -15, drank: 5, thirsty: -10, petted: 5 },   // nightly happiness change
    camelStormLoss: 8,            // happiness lost each sandstorm hour she is outside her shelter
    affectionMax: 5,              // hearts; petting once a day adds one, two days without petting removes one
    /* her condition, best first: speed (times walking) and saddlebag capacity */
    camelTiers: [
      { id: 'veryHappy', name: 'Very happy', speed: 2.2, carry: 60 },
      { id: 'happy', name: 'Happy', speed: 2.0, carry: 60 },
      { id: 'normal', name: 'Normal', speed: 1.7, carry: 50 },
      { id: 'hungry', name: 'Hungry', speed: 1.2, carry: 30 },
      { id: 'tired', name: 'Very tired', speed: 1.0, carry: 15 }
    ],
    camelWhistleMinutes: 20,      // game minutes for her to walk over from the next place
    manurePerPile: 2,             // manure she leaves each morning (1 when hungry or tired)
    /* land and problems */
    weedChance: 0.08,             // chance per crop each morning (from day 4) to grow a weed
    weedGrowth: 0.5,              // a weedy crop grows only half a day per watered day
    floodRows: [7, 8],            // low field rows next to the falaj that flood in heavy rain
    floodLoss: 1,                 // days of growth a flooded crop loses
    ditchReach: 2,                // a ditch protects low tiles up to 2 tiles away
    sandTiles: 4,                 // field tiles covered by a sandstorm
    hotSecondWaterMinute: 12 * 60, // on hot days the second watering must be after noon
    droughtRefill: 0.5,           // share of the can filled in a drought
    /* crop care: days neglected in a row -> state (date palms take twice as long) */
    neglect: { thirsty: 1, stopped: 2, wilted: 3, dead: 4 },
    pickupChance: 0.6,            // chance each morning of something to pick up on the Oasis Path
    specialDiscount: 0.25,        // the souq's seed of the day is this much cheaper
    saveKey: 'oasisDays.save.v1', // same key as v1.0 so old saves keep working (this is save slot 1;
                                  // slots 2 and 3 add ".slot2" / ".slot3", the last used slot is in ".last")
    saveSlots: 20,                // farms kept in this browser (Load lists them newest first)
    autosaveSeconds: 60,          // autosave after this many seconds of play (also on travel, sales, orders, missions)
    backupKey: 'oasisDays.save.backup', // a copy of an older save is kept here before upgrading
    settingsKey: 'oasisDays.settings'
  };

  /* Rashid's rare goods (only on days his caravan is in the village) */
  OD.CARAVAN_GOODS = {
    okraSeeds: { name: 'Okra seeds (rare)', price: 35, gives: { seeds: 'okra', n: 3 }, desc: 'From the coast. Fruits every 2 days.' },
    goldSadu: { name: 'Golden Sadu saddle', price: 150, gives: { saddle: 'gold' }, desc: 'A woven saddle blanket for your camel. She loves it (+15 happiness).' }
  };

  /* ---------------- weather ----------------
   * chance: weight for the daily roll (from day calmDays+1). problem: never two days in a row. */
  OD.WEATHER = {
    sunny: { name: 'Sunny', chance: 60, hazard: false,
      today: 'The sky is clear and kind today, young farmer. A good day for honest work.',
      tomorrow: 'Tomorrow the sun will smile on us again.' },
    hot: { name: 'Hot', chance: 15, hazard: true,
      today: 'The sun is fierce today. Water your crops in the morning and again after noon, or they will thirst.',
      tomorrow: 'I feel a heavy heat coming tomorrow. Fill your can early.' },
    lightRain: { name: 'Light rain', chance: 12, hazard: false,
      today: 'A gentle rain blesses the oasis today — the sky waters your crops for you.',
      tomorrow: 'The clouds are gathering softly. A little rain may visit us tomorrow.' },
    drought: { name: 'Drought', chance: 6, hazard: true,
      today: 'The falaj runs low today. Your can will fill only halfway, so carry water wisely.',
      tomorrow: 'The wind is dry and hot. The falaj may run low tomorrow.' },
    heavyRain: { name: 'Heavy rain', chance: 4, hazard: true,
      today: 'Heavy rain today! The low rows beside the falaj may flood tonight. Dig drainage ditches on the sand next to them with your hoe.',
      tomorrow: 'Dark clouds sit on the mountains. Heavy rain may come tomorrow — think of drainage ditches.' },
    sandstorm: { name: 'Sandstorm', chance: 3, hazard: true,
      today: 'A sandstorm is upon us! Keep {camel} in her shelter. Tomorrow, clear the sand from your field with the hoe.',
      tomorrow: 'The wind is changing, young farmer. A sandstorm may reach us tomorrow. Keep {camel} in her shelter.' }
  };
  OD.WEATHER_ORDER = Object.keys(OD.WEATHER);
  OD.CALM_DAYS = 3;              // the first days are always sunny

  /* ---------------- the three places ---------------- */
  OD.PLACES = {
    farm: { name: 'The Farm' },
    path: { name: 'The Oasis Path' },
    village: { name: 'The Souq Village' }
  };

  /* ---------------- crops ----------------
   * Adding a crop here is enough: it gets a seed slot in the item bar, a line in the
   * souq (buy and sell), the orders board can ask for it, and old saves get 0 of it.
   *  seedPrice / sellPrice: coins          stageDays: watered days per growth picture
   *  regrow: watered days to fruit again after a harvest (0 = used up)
   *  rare: true = not sold at the souq (only Rashid the trader gives these seeds)
   *  look: how a crop without its own drawing in art.js is drawn:
   *        style 'bush' | 'stake' | 'vine', leaf colour, fruit colour
   *  tough: true = takes twice as long to suffer from neglect (date palms)
   *  feed: true = camel food (alfalfa); buyPrice = what the souq charges for the feed itself
   * Balanced with a 14-day simulation (see MECHANICS.md): mint, tomato and watermelon earn
   * about 80-90 coins per tile in 14 days; dates are a long-term investment. */
  OD.CROPS = {
    mint: {
      seedPrice: 5, sellPrice: 15, stageDays: [1, 1, 1], regrow: 2,
      name: 'Mint', plural: 'mint', seed: 'Mint seeds', color: '#5cc46a'
    },
    tomato: {
      seedPrice: 20, sellPrice: 20, stageDays: [1, 2, 2], regrow: 2,
      name: 'Tomato', plural: 'tomatoes', seed: 'Tomato seeds', color: '#e0402a'
    },
    watermelon: {
      seedPrice: 40, sellPrice: 85, stageDays: [2, 2, 3], regrow: 0,
      name: 'Watermelon', plural: 'watermelons', seed: 'Watermelon seeds', color: '#2f7a2f'
    },
    dates: {
      seedPrice: 100, sellPrice: 65, stageDays: [4, 4, 4], regrow: 4, tough: true,
      name: 'Dates', plural: 'dates', seed: 'Palm offshoot', color: '#b8601c'
    },
    okra: {
      seedPrice: 30, sellPrice: 12, stageDays: [1, 1, 2], regrow: 2, rare: true,
      name: 'Okra', plural: 'okra', seed: 'Okra seeds (rare)', color: '#7fbf3f',
      look: { style: 'stake', leaf: '#4f9a40', fruit: '#8fd14f' }
    },
    alfalfa: {
      seedPrice: 5, sellPrice: 8, buyPrice: 10, stageDays: [1, 1, 1], regrow: 2, feed: true,
      name: 'Alfalfa (jet)', plural: 'alfalfa', seed: 'Alfalfa seeds', color: '#9ccf5a',
      look: { style: 'bush', leaf: '#5fa84a', fruit: '#b8e070' }
    }
  };
  Object.keys(OD.CROPS).forEach(function (id) { OD.CROPS[id].id = id; });
  OD.CROP_ORDER = Object.keys(OD.CROPS);

  OD.cropTotalDays = function (type) {
    return OD.CROPS[type].stageDays.reduce(function (a, b) { return a + b; }, 0);
  };
  /* stage 0..stageDays.length; the last stage is ripe */
  OD.cropStage = function (crop) {
    var days = OD.CROPS[crop.type].stageDays, sum = 0;
    for (var i = 0; i < days.length; i++) {
      sum += days[i];
      if (crop.growth < sum) return i;
    }
    return days.length;
  };
  OD.cropRipe = function (crop) {
    return crop.growth >= OD.cropTotalDays(crop.type);
  };
  /* coins per tile per watered day over `days` days, seed cost included (balance table) */
  OD.cropProfitPerDay = function (type, days, freeSeed) {
    var d = OD.CROPS[type], T = OD.cropTotalDays(type);
    if (!d.regrow) return (d.sellPrice - (freeSeed ? 0 : d.seedPrice)) / T;
    var harvests = days < T ? 0 : 1 + Math.floor((days - T) / d.regrow);
    return (harvests * d.sellPrice - (freeSeed ? 0 : d.seedPrice)) / days;
  };

  /* a 14-day (or longer) simulation of one tile, watered every day, replanting one-harvest crops:
   * total coins earned minus seeds bought (used for the balance table and the self-test) */
  OD.cropSimulate = function (type, days, freeSeed) {
    var d = OD.CROPS[type], T = OD.cropTotalDays(type), coins = 0, growth = 0, planted = true;
    coins -= freeSeed ? 0 : d.seedPrice;
    for (var day = 1; day <= days; day++) {
      if (!planted) { coins -= freeSeed ? 0 : d.seedPrice; planted = true; growth = 0; }
      growth++;
      if (growth >= T) {
        coins += d.sellPrice;
        if (d.regrow) growth = T - d.regrow; else planted = false;
      }
    }
    return coins;
  };

  /* ---------------- food (Hessa's stand in the Souq Village; eat it from the item bar) ---------------- */
  OD.FOODS = {
    dateSnack: { price: 8, energy: 10, name: 'Dates', color: '#b8601c' },
    mintTea: { price: 12, energy: 15, name: 'Mint tea', color: '#8fd14f' }
  };
  Object.keys(OD.FOODS).forEach(function (id) { OD.FOODS[id].id = id; });

  /* The item bar: two tools, a seed bag for every crop, then the food. Built from the data. */
  OD.HOTBAR = [{ id: 'hoe', kind: 'tool' }, { id: 'can', kind: 'tool' }, { id: 'manure', kind: 'manure' }]
    .concat(OD.CROP_ORDER.map(function (id) { return { id: id, kind: 'seed' }; }))
    .concat(Object.keys(OD.FOODS).map(function (id) { return { id: id, kind: 'food' }; }));

  /* ---------------- people of the oasis (fictional) ---------------- */
  OD.PEOPLE = {
    saeed: {
      name: 'Uncle Saeed', role: 'old date farmer', mult: 1.4,
      wants: ['tomato', 'dates'],
      take: ['Bless you! My old knees thank you.', 'Good, good. Bring them when they are ripe — no rush, but no dawdling!'],
      done: ['Wonderful! As fine as the ones my father grew.', 'Ah, that smell! You have a farmer\'s hands.'],
      late: 'Never mind, there will be other harvests.',
      advice: [
        'Feed and water {camel} every morning. A happy camel walks fast and carries much.',
        'Store your harvest, load the camel, and go to the souq once a day. Planning saves your legs.',
        'Manure from {camel} makes young crops grow a day faster. Use it on slow crops.',
        'Weeds steal water from your crops. Pull them when you see them.',
        'If the soil stays dry, a crop first thirsts, then stops growing, then wilts. Water brings it back.',
        'Date palms are slow, but once grown they give dates for years. Plant them early.'
      ],
      stories: [
        'When I was a boy, the falaj sang all night. My mother washed clothes in it while we raced palm leaves down the channel.',
        'The ghaf tree on the path is older than my grandfather. Its roots go so deep they drink from water we cannot see.',
        'Hessa\'s mother made the best mint tea in the whole valley. Hessa keeps her teapot like a treasure.',
        'Rashid\'s grandfather and mine traded dates for salt and cloth. Our families have been friends for a hundred years.',
        'They say the first camel of this oasis found the mother spring by smelling the water from far away. Never underestimate a camel!'
      ],
      falajDone: 'Listen! Do you hear it? The falaj sings again! You have given this oasis its heart back. Take these palm offshoots — plant them where the water runs.'
    },
    hessa: {
      name: 'Hessa', role: 'Saeed\'s daughter, loves mint tea', mult: 1.5,
      wants: ['mint'],
      take: ['Yay! Mint tea for everyone!', 'Thank you! Fresh mint makes the best tea.'],
      done: ['Thank you! I will make you a glass of mint tea too!', 'It smells so good! Baba, look!'],
      late: 'Oh… maybe next time?',
      chat: ['Baba says you are the one who will bring the water back!', 'Do you like mint tea? I make it with lots of fresh mint!', 'When the falaj flows, I want to put my feet in the water!', 'The ghaf tree is the best place for a nap. Shh, don\'t tell Baba.']
    },
    rashid: {
      name: 'Rashid', role: 'caravan trader', mult: 1.7,
      wants: ['watermelon', 'tomato', 'mint', 'dates'],
      take: ['A deal, friend. My caravan leaves soon — do not be late.', 'Excellent. The coast towns will pay well for these.'],
      done: ['Splendid! Word of your farm will travel far.', 'A fair trade, as always. Until the next caravan!'],
      rare: 'And take these — rare okra seeds from the coast.',
      late: 'The caravan cannot wait. Until next time, friend.',
      chat: ['My camels are resting, but my order book is not! See the board at the stall.', 'One day, when the caravans come back to the oasis, I will stay for good.', 'The coast towns pay well for fresh crops from the oasis.']
    }
  };

  /* Orders: quantity range per person and crop; deadline = growing days + slack. */
  OD.ORDERS = {
    sizes: {
      hessa: { mint: [2, 4] },
      saeed: { tomato: [3, 5], dates: [2, 3] },
      rashid: { watermelon: [3, 4], tomato: [7, 9], mint: [8, 10], dates: [5, 6] }
    },
    slackDays: { hessa: 2, saeed: 3, rashid: 4 },
    rashidFromDay: 3,         // Rashid's caravan can pass by from this day
    rashidChance: 0.35,       // chance each morning, when no Rashid order is up
    rareSeedChance: 0.5,      // Rashid adds 3 okra seeds to the reward
    rareSeeds: 3,
    openDays: 3               // an order nobody takes disappears after this many days
  };

  /* ---------------- oasis restoration ---------------- */
  OD.GOALS = [
    { id: 'falaj', title: 'Clear the falaj channel', desc: 'Pay the diggers and feed them: bring coins, tomatoes and mint to Uncle Saeed at his house in the Souq Village (Falaj tab). You can bring them a little at a time.',
      need: { coins: 150, tomato: 5, mint: 6 }, reward: { dates: 2 } },
    // (ids stay the same as in older saves)
    { id: 'souq', title: 'Bring the caravans back', desc: 'Rashid the caravan trader returns to stay and brings rare goods every week.', soon: true },
    { id: 'grove', title: 'Revive the palm grove', desc: 'Bring the old date palms back to life.', soon: true },
    { id: 'pen', title: 'Build the animal pen', desc: 'A pen for goats and sheep, and a perch for a falcon.', soon: true },
    { id: 'festival', title: 'The Water Festival', desc: 'Celebrate the water with the whole oasis.', soon: true }
  ];

  /* ---------------- the opening story ---------------- */
  OD.STORY = [
    'Long ago, the falaj carried cool water from the mountains, and the oasis was green with palms and gardens.',
    'Then the channel filled with sand and the water stopped. One by one, the families packed up and left.',
    'Only Uncle Saeed and his young daughter Hessa stayed, caring for the last date palms.',
    'The oasis folk have chosen you to bring the water back. With a gentle camel at your side, grow crops, help your neighbours — and clear the falaj!'
  ];

  /* Every message on screen. {name} parts are filled in by the game. */
  OD.TEXT = {
    title: 'Oasis Days',
    subtitle: 'A little farm in the desert oasis',
    newGame: 'New game',
    continueGame: 'Continue',
    continueInfo: 'Day {day} · {place} · {coins} coins',
    continueAs: 'Continue as {name}',
    /* new game (v1.3.1) */
    newGameTitle: 'A new farm',
    farmerNameQ: 'Your farmer\'s name',
    camelNameQ: 'Your camel\'s name',
    farmerNamePh: 'Your name (A to Z)',
    startFarm: 'Start farming!',
    replaceTitle: 'You already keep 20 farms. Which old farm should make room for the new one?',
    replaceInfo: '{name} · Day {day} · {coins} coins',
    replaceThis: 'Remove this farm',
    confirmReplaceFarm: 'This farm will be deleted ({info}). Are you sure?',
    yesReplaceFarm: 'Yes, delete it and start',
    savedOnDevice: 'Your farm is saved on this device. Use Settings > Export save to move it to another device.',
    /* saving (v1.2.5) */
    saveBtn: 'Save',
    savedTick: 'Saved ✓',
    loadBtn: 'Load',
    settings: 'Settings',
    slotTitleNew: 'New game — choose a save slot',
    slotTitleLoad: 'Load a farm (most recently played first)',
    slotTitleImport: 'Import — choose a save slot',
    slotName: 'Farm {n}',
    slotEmpty: 'Empty',
    slotBroken: 'This slot cannot be read',
    slotInfo: '{name} · Day {day} · {place} · {coins} coins',
    slotPlayed: 'Last played {when}',
    slotCurrent: 'current game',
    useSlot: 'Start here',
    replaceSlot: 'Replace',
    deleteSlot: 'Delete',
    importHere: 'Import here',
    confirmDelete: 'Delete the game in slot {n} ({info})? This cannot be undone.',
    confirmReplace: 'Replace the game in slot {n} ({info})? That game will be lost.',
    yesDelete: 'Yes, delete it',
    yesReplace: 'Yes, replace it',
    slotDeleted: 'Slot {n} is empty now',
    cancel2: 'Cancel',
    backupTitle: 'Save backup',
    exportSave: 'Export save',
    importSave: 'Import save',
    backupNote: '"Export save" downloads a small file with your game. On another computer (or browser), open the game, go to Settings and use "Import save" to load that file.',
    exported: 'Save file downloaded',
    nothingToExport: 'There is no saved game to export yet.',
    importOk: 'Save imported into slot {n}',
    importFailTitle: 'This file cannot be loaded',
    importEmpty: 'The file is empty.',
    importNotSave: 'This is not an Oasis Days save file. Pick the file made with "Export save" (oasis-days-save-….json).',
    importNewer: 'This save comes from a newer version of Oasis Days. Please update the game first.',
    importBroken: 'This save file is damaged and cannot be read.',
    importTooBig: 'This file is far too big to be an Oasis Days save.',
    storageWarn: 'Your browser is not letting the game save (storage is blocked or full). Use "Export save" to keep a copy of your game.',
    storageWarnTitle: 'Saving is not working',
    welcomeBack: 'Welcome back! Day {day}, {time} — {place}',
    newGameSlotNote: 'Your current game is saved first.',
    howTo: 'How to play',
    back: 'Back',
    next: 'Next',
    startFarming: 'Start farming!',
    skip: 'Skip',
    skipStory: 'Skip story',
    ok: 'OK',
    resume: 'Resume',
    paused: 'Paused',
    mainMenu: 'Main menu',
    mainMenuNote: 'Your game is saved automatically. You can close the page any time.',
    close: 'Close',
    hoe: 'Hoe',
    can: 'Watering can',
    bigCan: 'Big watering can',
    day: 'Day',
    energy: 'Energy',
    water: 'Water',
    coins: 'Coins',
    souq: 'Souq stall',
    souqHello: 'Uncle Saeed: "Welcome, neighbour! Fresh seeds, fair prices."',
    tabOrders: 'Orders',
    tabSell: 'Sell',
    tabBuy: 'Seeds',
    tabFood: 'Food',
    tabUpgrade: 'Upgrade',
    tabFalaj: 'Falaj',
    sell1: 'Sell 1',
    sellAll: 'Sell all',
    sellEverything: 'Sell everything',
    buy1: 'Buy 1',
    buy5: 'Buy 5',
    buy: 'Buy',
    owned: 'Owned',
    have: 'you have {n}',
    nothingToSell: 'Nothing to sell yet. Grow and harvest crops first!',
    bigCanDesc: 'Holds {big} water instead of {small}.',
    foodDesc: '+{e} energy · eat from the item bar · up to {max} snacks a day',
    rareNote: 'Rare seeds are not sold here — Rashid the trader sometimes brings them.',
    sleepTitle: 'Tent',
    sleepQ: 'Sleep until morning? The game will be saved.',
    sleepYes: 'Sleep',
    sleepNo: 'Not yet',
    tooTired: 'Too tired! Rest under the ghaf tree, eat a snack, or sleep in the tent.',
    canEmpty: 'The can is empty — fill it at any water: the falaj or the mother spring.',
    canFull: 'The can is already full.',
    refilled: 'Watering can filled!',
    alreadyWet: 'Already watered today.',
    waterSoil: 'Water dug soil or crops.',
    noSeeds: 'No seeds left — buy more at the souq.',
    cantTill: 'You can only dig in the field.',
    alreadyTilled: 'Already dug. Plant some seeds!',
    needTilled: 'Dig the soil with the hoe first.',
    occupied: 'Something is already growing here.',
    growing: '{crop}: {n} more watered day(s)',
    harvested: '+1 {crop}',
    goodMorning: 'Good morning! Day {day}',
    saved: 'Game saved',
    saveFailed: 'Could not save in this browser',
    passedOut: 'You fell asleep outside… (less energy today)',
    lateWarn: 'It is getting late — head to the tent.',
    notEnough: 'Not enough coins.',
    bought: 'Bought {n} × {item}',
    sold: 'Sold for {p} coins',
    upgraded: 'You got the big watering can!',
    ate: '{food}: +{e} energy',
    noFood: 'No {food} left — buy some at Hessa\'s stand in the Souq Village.',
    full: 'You are full! No more snacks today.',
    energyFull: 'Your energy is already full.',
    rested: 'You rest in the cool shade of the ghaf tree. +{e} energy',
    restedAlready: 'You already rested under the ghaf tree today.',
    hintSleep: 'Sleep',
    hintShop: 'Open souq',
    hintFill: 'Fill can',
    hintHarvest: 'Harvest',
    hintDig: 'Dig',
    hintWater: 'Water',
    hintPlant: 'Plant',
    hintEat: 'Eat',
    hintRest: 'Rest in the shade',
    hintTalk: 'Talk',
    use: 'Use',
    tool: 'Item',
    menu: 'Menu',
    tip: 'Tip',

    /* orders board */
    ordersIntro: 'Orders pay more than plain selling. Take one, grow the crops, then deliver here.',
    noOrders: 'No orders right now. New ones come in the morning.',
    orderLine: '{qty} {crop}',
    orderDays: 'in {n} day(s)',
    orderDue: 'due in {n} day(s)',
    orderDueToday: 'due today!',
    orderReward: '{p} coins',
    orderRare: '+ rare seeds',
    take: 'Take',
    deliver: 'Deliver',
    youHave: 'you have {n}',
    orderDone: 'Order done! +{p} coins',
    orderLate: '{who}\'s order ran out of time.',
    newOrder: 'New order on the souq board from {who}.',
    caravan: 'Rashid\'s caravan has arrived at the oasis!',

    /* restoration */
    restoration: 'Oasis Restoration',
    restoreIntro: 'Bring the water back, step by step.',
    comingSoon: 'Coming soon',
    goalDone: 'Done!',
    deliverAt: 'Bring them to Uncle Saeed at his house in the Souq Village (Falaj tab) — a little at a time is fine.',
    stillNeeded: 'Still needed: {need}.',
    falajProgress: 'Falaj progress: {pct}%',
    give: 'Give',
    giveCoins: 'Give {n} coins',
    giveCrop: 'Give {n} {crop}',
    nothingToGive: 'You have nothing more to give for this right now.',
    falajCleared: 'The falaj flows again!',
    falajHere: 'Help clear the falaj: bring coins, tomatoes and mint to Uncle Saeed at his house (Falaj tab).',
    falajDoneNote: 'The channel is clear and the water reaches the whole farm.',

    /* sound settings */
    sound: 'Sound',
    musicVol: 'Music',
    sfxVol: 'Effects',
    mute: 'Mute all',
    soundNote: 'Sound starts after your first key press or tap.',

    /* first-day tips. {use} = "press Space" or "tap USE"; {pickHoe} etc. explain choosing an item */
    tipWalk: 'Walk down over the little bridge to the brown field ({move}).',
    tipPickHoe: 'Pick the hoe: {pickHoe}.',
    tipDig: 'Face a field tile and {use} to dig it with the hoe.',
    tipPickSeeds: 'Pick a seed bag: {pickSeeds}.',
    tipPlant: 'Face the dug soil and {use} to plant the seeds.',
    tipPickCan: 'Pick the watering can: {pickCan}.',
    tipWater: 'Face the seeds and {use} to water them. Crops only grow on days they are watered!',
    tipMore: 'Nice! Dig, plant and water a few more tiles. Weeds and rocks on new land: clear them with the hoe first.',
    tipCamel: 'Now visit {camel} at her shelter (top right): {use} next to her to feed her alfalfa, and fill her water trough with the can.',
    tipRefill: 'The can is empty! Stand next to the water (the falaj), pick the can and {use} to refill it.',
    tipTired: 'Energy is low. Rest under the ghaf tree, eat a snack, or sleep in the tent.',
    tipHarvest: 'A crop is ready! Face it and {use} to pick it, then sell it at the souq.',
    tipSleep: 'Done for today? Face the tent (top left) and {use} to sleep. That starts a new day and saves the game.',

    /* Uncle Saeed's morning hints */
    hintFalaj: 'For the falaj I still need {need}. Bring them to my house in the Souq Village — the Falaj tab — a little at a time is fine.',
    hintFalajAlmost: 'We are so close — just {need} more and the diggers can start on the falaj!',
    hintNextGoal: 'The water flows again, thanks to you. Next, we must bring the caravans back, so Rashid can stay for good — that work starts in a later update.',
    hintOrders: 'The orders board at my stall pays better than plain selling.',
    hintGhaf: 'Tired? Rest under the old ghaf tree on the Oasis Path — its shade is a gift.',
    hintWaterDaily: 'Remember: crops only grow on days you water them.',
    hintRashid: 'Rashid\'s caravan is in town. His orders are big, but he pays very well!',
    hintCamelHungry: 'And don\'t forget to feed and water {camel} — a hungry camel walks slowly and carries less.',

    /* v1.1: places, camel, storehouse, farming steps, weather */
    story: 'Story',
    map: 'Map',
    mapTitle: 'Map of the oasis',
    mapYou: 'You are here',
    mapCamel: '{camel}',
    mapNote: 'Walk off the edge of a place at a signpost to travel. Each trip takes {walk} minutes on foot, {ride} riding.',
    newGameQ: 'Start a new game? Your current game is saved first, then you choose a save slot for the new one.',
    newGameYes: 'Yes, new game',
    cancel: 'Cancel',
    nameCamelTitle: 'Your camel',
    nameCamelQ: 'Uncle Saeed gives you a gentle she-camel. What will you call her?',
    nameCamelOk: 'That\'s her name!',
    camelTitle: '{camel}',
    ride: 'Ride',
    dismount: 'Dismount',
    feed: 'Feed alfalfa',
    feedHave: 'you have {n}',
    rename: 'Rename',
    camelHappy: 'Happiness',
    camelFed: 'Fed today',
    camelHungry: 'Not fed yet today',
    camelTrough: 'Trough water',
    camelCarry: 'Saddlebags',
    camelMood: 'Mood',
    moodHappy: 'happy — fast, carries {n}',
    moodOk: 'content — carries {n}',
    moodHungry: 'hungry — slower, carries less',
    fedCamel: '{camel} munches the alfalfa happily.',
    camelAlreadyFed: '{camel} has already eaten today.',
    noAlfalfa: 'No alfalfa with you! Take some from the storehouse, grow it, or buy feed at the souq stall.',
    rideOn: 'You climb onto {camel}.',
    rideOff: 'You climb down from {camel}.',
    noRideHere: 'Find open ground to climb down.',
    camelWontCarry: '{camel} is hungry, so she carries less. Feed her to fill her saddlebags.',
    storehouse: 'Storehouse',
    storeIntro: 'Your bag holds {bag}. Store your harvest here, and load it onto {camel} to take to the souq.',
    inBag: 'Bag',
    inStore: 'Store',
    onCamel: 'Camel',
    storeAll: 'Put bag in store',
    take1: 'Take 1',
    takeAll: 'Take all',
    loadAll: 'Load all onto {camel}',
    unloadAll: 'Unload {camel}',
    camelNotNear: 'Bring {camel} next to the storehouse to load her.',
    stored: 'Stored {n} crops.',
    loaded: 'Loaded {n} crops onto {camel}.',
    unloaded: 'Unloaded {n} crops.',
    bagFull: 'Your bag is full ({n}). Put crops in the storehouse.',
    camelFull: 'The saddlebags are full.',
    nothingStored: 'Nothing to move.',
    manureItem: 'Camel manure',
    manureGot: '+{n} manure',
    noManure: 'No manure. {camel} leaves a pile in her shelter every morning.',
    manured: 'Manure added — this crop will grow 1 day faster.',
    alreadyManured: 'This soil already has manure.',
    clearFirst: 'Clear the {what} with the hoe first.',
    cleared: 'Cleared!',
    weedPulled: 'Weed pulled!',
    sandCleared: 'Sand cleared!',
    sandOnPlot: 'Sand covers this soil — clear it with the hoe.',
    ditchDug: 'Drainage ditch dug — the nearby low rows are safe from floods.',
    ditchHere: 'Already a ditch here.',
    troughFilled: 'Trough: {n}/{max} water.',
    troughFull: 'The trough is full.',
    troughLook: 'Trough: {n}/{max} water. Fill it with the watering can.',
    waterAgain: 'Watered again — this crop will grow even in the heat.',
    waterAfterNoon: 'Hot day: water again after 12:00.',
    halfRefill: 'Drought: the channel only half-filled your can.',
    wilted: '{n} crop(s) are wilting. Water them — they recover when watered.',
    died: '{n} crop(s) died after 4 dry days in a row.',
    flooded: '{n} crop(s) in the low rows were set back by the flood.',
    sanded: 'The sandstorm covered {n} field tile(s) with sand.',
    camelStorm: '{camel} was out in the sandstorm and is unhappy.',
    weedsGrew: 'Weeds sprouted on {n} crop(s). Pull them!',
    signFarm: 'The Farm',
    signPath: 'The Oasis Path',
    signVillage: 'The Souq Village',
    house: 'Uncle Saeed\'s house: advice, stories and the falaj.',
    teaStand: 'Hessa\'s mint tea stand smells wonderful.',
    caravanEmpty: 'Rashid\'s caravan spot. His caravan visits from time to time.',
    weatherToday: 'Weather today: {w}.',
    hintClear: 'Clear',
    hintDitch: 'Dig ditch',
    hintManure: 'Add manure',
    hintPull: 'Pull weed',
    hintCollect: 'Collect manure',
    hintTrough: 'Fill trough',
    hintCamel: 'Camel',
    hintStore: 'Storehouse',
    hintDismount: 'Dismount',
    hintWater2: 'Water again',
    hintLook: 'Look',
    bagLabel: 'Bag',
    /* corrected v1.1 spec additions */
    pet: 'Pet her',
    petted: '{camel} nuzzles you happily. ♥',
    pettedAlready: '{camel} already had her cuddle today.',
    whistle: 'Whistle for {camel}',
    whistled: 'You whistle. {camel} is on her way!',
    camelHere: '{camel} is already here.',
    camelArrived: '{camel} has arrived.',
    camelHunger: 'Hunger', camelHydration: 'Hydration', camelAffection: 'Affection',
    camelCondition: 'Condition: {tier} — {speed}× speed, carries {carry}',
    camelElsewhere: '{camel} is at {place}.',
    camelBack: '{camel} walks back to her shelter for the night.',
    taskBoard: 'Today\'s tasks',
    toolBox: 'Tool box',
    toolHoe: 'Hoe — clears weeds (2 energy) and rocks (5), digs soil (4), clears sand (2) and digs drainage ditches on sand beside the field (5).',
    toolCan: 'Watering can — waters soil (2 energy) and fills the camel\'s water trough. Refill at any water.',
    toolManure: 'Camel manure — add to dug soil or a young crop: the first growing period is 1 day shorter (once per planting).',
    toolHands: 'Your hands — pull weeds (2), harvest (1), pick things up, pet your camel. Free: feeding the camel, collecting manure, loading.',
    springLevel: 'The mother spring. Falaj water level: {level}.',
    levelNormal: 'normal', levelLow: 'low (drought)', levelHigh: 'high (rain)',
    pickedDates: 'You found fallen dates! +1 Dates',
    pickedSeeds: 'You found wild {seed}! +{n}',
    houseTitle: 'Uncle Saeed\'s house',
    houseIntro: 'Uncle Saeed pours you a small cup of coffee.',
    advice: 'Advice', storyTime: 'A story', specialTask: 'Falaj',
    teaStandTitle: 'Hessa\'s mint tea & food stand',
    teaHello: 'Hessa: "Fresh mint tea and sweet dates! They give you energy for the fields."',
    caravanTitle: 'Rashid\'s caravan',
    caravanHello: 'Rashid: "Treasures from far away, friend — only while my caravan is here."',
    caravanAway: 'The caravan spot is empty today. Rashid comes on some days.',
    tabGoods: 'Goods',
    goodsIntro: 'Today\'s goods change every day.',
    seedOfDay: 'Seed of the day: {seed} {pct}% off!',
    alfalfaFeed: 'Alfalfa feed (camel food)',
    qty: 'Amount',
    qtyAll: 'All',
    sellAllEverywhere: 'Sell all (keeps camel feed)',
    nothingLost: 'Bag or saddlebags full — the rest stays safely in the storehouse.',
    harvestToStore: 'Bag full — this harvest went straight to the storehouse.',
    careThirsty: 'thirsty', careStopped: 'not growing (needs water)', careWilted: 'wilted — water it!',
    cropDied: '{n} crop(s) died after 4 dry days in a row.',
    cropsWilting: '{n} crop(s) are wilting — water them today and they will recover!',
    musicChoice: 'Music',
    musicAuto: 'Auto (by time of day)',
    musicOff: 'Off',
    trackMorning: 'Morning Palms', trackAfternoon: 'Falaj Breeze', trackNight: 'Desert Stars',
    forecastTomorrow: 'Tomorrow: {w}',
    storyReplayNote: 'Replaying the story does not change your progress.',
    backupMade: 'Your old save was backed up and upgraded to version {v}.',
    wildPick: 'Pick up'
  };

  /* text for a key, with {name} parts filled in from vars */
  OD.t = function (key, vars) {
    var s = OD.TEXT[key] !== undefined ? OD.TEXT[key] : key;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] === undefined ? m : String(vars[k]); });
    return s;
  };
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  OD.esc = esc;
  /* the same text, made safe to put inside HTML */
  OD.html = function (key, vars) { return esc(OD.t(key, vars)); };
  OD.slotIndex = function (id) { for (var i = 0; i < OD.HOTBAR.length; i++) if (OD.HOTBAR[i].id === id) return i; return -1; };
  OD.itemName = function (slot) {
    if (slot.kind === 'seed') return OD.CROPS[slot.id].seed;
    if (slot.kind === 'manure') return OD.TEXT.manureItem;
    if (slot.kind === 'compost') return OD.TEXT.compostItem;
    if (slot.kind === 'food') return OD.FOODS[slot.id].name;
    if (slot.id === 'can' && OD.Game && OD.Game.state && OD.Game.state.tools) return OD.TOOLS.can[OD.Game.state.tools.can].name;
    if (slot.id === 'hoe' && OD.Game && OD.Game.state && OD.Game.state.tools) return OD.TOOLS.hoe[OD.Game.state.tools.hoe].name;
    return OD.TEXT[slot.id];
  };
})(window.OD);
