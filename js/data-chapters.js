/* Oasis Days — v1.2 "Chapters of the Oasis" data: the five lands and their missions,
 * farmer levels, tool upgrades, the Falaj valley (sections, plots, water turns), the
 * new people and the chapter story scenes. All numbers live here; see HOW_TO_EDIT.txt.
 *
 * A mission is { id, text, goal, stat } or { id, text, goal, check }:
 *   stat:  a counter in state.stats (see OD.STAT_LIST); progress counts from the moment
 *          the land started, unless abs: true (then the whole game counts)
 *   check: a named rule in chapters.js (OD.MISSION_CHECKS) for things that are not counters
 *   xp:    optional; default 25 for a main mission, 15 for a star mission */
(function (OD) {
  'use strict';

  /* counters the game keeps in state.stats (missions can use any of them) */
  OD.STAT_LIST = ['cleared', 'harvested', 'orders', 'rashidOrders', 'earned', 'stored', 'soldFromCamel',
    'petDays', 'camelStreakBest', 'camelStreakNow', 'noWiltBest', 'noWiltNow', 'repaired', 'turnHarvests', 'valleyRests', 'planted', 'grovePollinated', 'groveDates', 'groveSyrup', 'festivals', 'eggs', 'honey', 'gazelles', 'bedsRotated', 'composted']
    .concat(['mint', 'tomato', 'watermelon', 'dates', 'okra', 'alfalfa'].map(function (c) { return 'harvested_' + c; }));

  OD.LANDS = [
    { id: 'little', name: 'The Little Farm', mood: 'Warm sand and the first green shoots.', color: '#e9cf96',
      places: ['farm', 'path', 'village'],
      missions: [
        { id: 'clear10', text: 'Clear 10 tiles of weeds and rocks', stat: 'cleared', goal: 10, abs: true },
        { id: 'firstCrop', text: 'Plant and harvest your first crop', stat: 'harvested', goal: 1, abs: true },
        { id: 'camel3', text: 'Feed and water {camel} 3 days in a row', stat: 'camelStreakBest', goal: 3, abs: true },
        { id: 'souqTrip', text: 'Store your harvest and sell it at the souq from {camel}\'s saddlebags', check: 'souqTrip', goal: 2 },
        { id: 'orders3', text: 'Complete 3 souq orders', stat: 'orders', goal: 3, abs: true },
        { id: 'earn300', text: 'Earn 300 coins in total', stat: 'earned', goal: 300, abs: true },
        { id: 'falaj', text: 'Clear the falaj channel (Uncle Saeed\'s house, Falaj tab)', check: 'falajGoal', goal: 100 }
      ],
      stars: [
        { id: 'pet5', text: 'Pet {camel} on 5 days', stat: 'petDays', goal: 5, abs: true },
        { id: 'mint20', text: 'Harvest 20 mint', stat: 'harvested_mint', goal: 20, abs: true },
        { id: 'noWilt5', text: 'Let no crop wilt for 5 days in a row', stat: 'noWiltBest', goal: 5, abs: true },
        { id: 'goodSoil', text: 'Rotate 3 beds (a new kind of crop next season) and make your first compost', check: 'goodSoil', goal: 4 }      // v4.2
      ],
      reward: { levelUp: true, tool: ['hoe', 1], coins: 50, text: 'Farmer level up, the iron hoe, and the road to the Falaj opens.' },
      scene: [
        ['saeed', 'Listen to that water! You did it, young farmer. The little farm is alive again.'],
        ['hessa', 'Even Baba smiled today. And look how happy {camel} is!'],
        ['saeed', 'Take this iron hoe. It was my father\'s — it bites the hard ground better than palm wood.'],
        ['saeed', 'Up the valley, north of the Oasis Path, old Khalfan keeps the falaj. The channel there is broken, and he could use young hands.'],
        ['hessa', 'The rocks on the valley road are cleared now. Ride {camel} north from the Oasis Path!']
      ] },
    { id: 'falaj', name: 'The Falaj', mood: 'A cool green valley where the water is shared by turns.', color: '#b9cf9a',
      places: ['falaj'],
      missions: [
        { id: 'repair3', text: 'Repair 3 broken falaj sections', stat: 'repaired', goal: 3, abs: true },
        { id: 'turnPlots3', text: 'Harvest crops in 3 valley plots watered by their turn', check: 'turnPlots', goal: 3 },
        { id: 'rashid2', text: 'Deliver 2 big orders to Rashid', stat: 'rashidOrders', goal: 2 },
        { id: 'level3', text: 'Reach farmer level 3', check: 'level', goal: 3 }
      ],
      stars: [
        { id: 'repair4', text: 'Repair all 4 falaj sections', stat: 'repaired', goal: 4, abs: true },
        { id: 'turn10', text: 'Harvest 10 crops from water-turn plots', stat: 'turnHarvests', goal: 10 },
        { id: 'valleyRest3', text: 'Rest under the valley ghaf on 3 days', stat: 'valleyRests', goal: 3 }
      ],
      reward: { tool: ['can', 2], coins: 100, text: 'The falaj bucket, and news of the old Palm Grove.' },
      scene: [
        ['khalfan', 'Do you hear it? The water runs through every turn again. My grandfather would weep with joy.'],
        ['rashid', 'And the caravan road through the valley is safe once more. Word travels fast, friend!'],
        ['khalfan', 'Take this falaj bucket. A keeper\'s bucket holds the water of a whole turn.'],
        ['saeed', 'Next, the old Palm Grove waits for us... but that is a story for another day.']
      ] },
    /* v2.4: Land 3, north of the Falaj. The old palms came back from the dry years only half alive:
       water each one on 3 different days, hand-pollinate its flowers, climb for the dates, press them into syrup */
    { id: 'grove', name: 'The Palm Grove', mood: 'Old date palms, tall and tired, waiting for water and careful hands.', color: '#c9a86a',
      places: ['grove'],
      teaser: 'Hand-pollinate the palms, climb for the harvest, make date syrup — and the caravans return.',
      missions: [
        { id: 'revive6', text: 'Bring 6 old palms back to life (water each on 3 days)', check: 'groveRevived', goal: 6 },
        { id: 'pollinate4', text: 'Hand-pollinate 4 flowering palms', stat: 'grovePollinated', goal: 4, abs: true },
        { id: 'dates20', text: 'Climb and harvest 20 grove dates', stat: 'groveDates', goal: 20, abs: true },
        { id: 'syrup3', text: 'Press 3 jars of date syrup', stat: 'groveSyrup', goal: 3, abs: true }
      ],
      stars: [
        { id: 'revive10', text: 'Bring all 10 old palms back to life', check: 'groveRevived', goal: 10 },
        { id: 'dates60', text: 'Harvest 60 grove dates', stat: 'groveDates', goal: 60, abs: true },
        { id: 'syrup8', text: 'Press 8 jars of date syrup', stat: 'groveSyrup', goal: 8, abs: true }
      ],
      reward: { coins: 250, text: 'The caravans return to the oasis, and news of the Mountain Terraces.' },
      scene: [
        ['khalfan', 'Look up, young farmer. Green crowns again, and bunches of gold hanging under them.'],
        ['rashid', 'I smelled your date syrup from the dunes! The caravans will stop here again, I promise you.'],
        ['saeed', 'My father planted the first of those palms. Thank you for not giving up on them.'],
        ['hessa', 'Baba says the mountain farmers need help too. Where do we go next?']
      ] },
    { id: 'terraces', name: 'The Mountain Terraces', soon: true, color: '#a9b4c2',
      teaser: 'Farm on stone terraces, watch for flash floods, keep goats — and meet the falcon.' },
    { id: 'coast', name: 'The Coast', soon: true, color: '#8fc7d9',
      teaser: 'Dive for pearls from a dhow, go fishing, and join the Water Festival finale.' }
  ];

  /* ---------------- farmer levels ----------------
   * xp: total XP needed for the level. bonus: what the level adds (they add up). */
  OD.LEVELS = [
    { level: 1, xp: 0, bonus: {}, text: 'Starting farmer' },
    { level: 2, xp: 400, bonus: { energy: 10 }, text: '+10 max energy' },
    { level: 3, xp: 900, bonus: { ride: 0.1 }, text: 'Riding 0.1× faster' },
    { level: 4, xp: 1500, bonus: { bag: 5 }, text: 'Bag +5' },
    { level: 5, xp: 2200, bonus: { seeds: 0.05 }, text: 'Seeds 5% cheaper' },
    { level: 6, xp: 3000, bonus: { energy: 10 }, text: '+10 max energy' },
    { level: 7, xp: 3900, bonus: { ride: 0.1 }, text: 'Riding 0.1× faster' },
    { level: 8, xp: 4900, bonus: { bag: 5 }, text: 'Bag +5' },
    { level: 9, xp: 6000, bonus: { seeds: 0.05 }, text: 'Seeds 5% cheaper (10% in all)' },
    { level: 10, xp: 7200, bonus: { energy: 10 }, text: '+10 max energy — Master of the Oasis' }
  ];
  /* XP for each action */
  OD.XP = { clear: 2, harvest: 2, order: 15, rashidOrder: 30, repair: 30, mission: 25, star: 15, falajGoal: 50 };

  /* ---------------- tools (level 0 is what you start with) ----------------
   * Bought from Obaid the blacksmith in the Souq Village, or given by a chapter. */
  OD.TOOLS = {
    hoe: [
      { name: 'Palm-wood hoe', energy: 1.0, desc: 'Light and simple.' },
      { name: 'Iron hoe', energy: 0.75, price: 220, desc: 'Digging and clearing cost a quarter less energy.' },
      { name: 'Fine iron hoe', energy: 0.5, price: 650, desc: 'Digging and clearing cost half the energy.' }
    ],
    can: [
      { name: 'Small watering can', capacity: 10, desc: 'Holds 10 water.' },
      { name: 'Large watering can', capacity: 30, price: 250, desc: 'Holds 30 water.' },
      { name: 'Falaj bucket', capacity: 50, price: 700, desc: 'A keeper\'s bucket: holds 50 water.' }
    ],
    bag: [
      { name: 'Cloth bag', capacity: 15, desc: 'Carries 15 items.' },
      { name: 'Sadu bag', capacity: 25, price: 180, desc: 'A woven Sadu bag: carries 25 items.' },
      { name: 'Large Sadu bag', capacity: 40, price: 500, desc: 'Carries 40 items.' }
    ]
  };

  /* ---------------- the Falaj valley ----------------
   * Sections: broken channel pieces (digits 1-4 in the valley map). A plot gets water
   * only when every section on its route is repaired, and only during its turn. */
  OD.FALAJ = {
    sections: {
      s1: { name: 'Central channel', cost: { stone: 4, wood: 2, coins: 40 } },
      s2: { name: 'West channel', cost: { stone: 5, wood: 3, coins: 60 }, needs: 's1' },
      s3: { name: 'East channel', cost: { stone: 6, wood: 3, coins: 80 }, needs: 's1' },
      s4: { name: 'South channel', cost: { stone: 8, wood: 4, coins: 120 }, needs: 's1' }
    },
    plots: {
      A: { route: ['s1'], turn: [6, 9] },
      B: { route: ['s1', 's2'], turn: [9, 12] },
      C: { route: ['s1', 's3'], turn: [12, 15] },
      D: { route: ['s1', 's4'], turn: [15, 18] }
    },
    stonePrice: 6,              // Khalfan sells stones
    woodPrice: 14,              // palm wood at the souq (Goods) or from Khalfan
    stonePiles: 2,              // stone piles to pick up in the valley each morning (+2 stones each)
    woodPiles: 1,               // fallen palm wood each morning (+1 wood)
    rockStone: 1,               // stones you get when clearing a rock on the farm
    droughtExtra: 4,            // drought chance weight added once the Falaj land is open
    rashidChance: 0.6           // Rashid visits more often in the Falaj chapter
  };

  OD.PEOPLE_EXTRA = {
    khalfan: {
      name: 'Khalfan', role: 'keeper of the falaj',
      intro: [
        'Welcome to the valley, young one. I am Khalfan. My family has kept this falaj for seven generations.',
        'Here the water is shared by turns. Look at the turn board by my house: plot A drinks at dawn, plot B in the morning, plot C after noon, plot D in the afternoon.',
        'During its turn the falaj waters the whole plot for you — no can needed. Outside its turn, you carry the water yourself.',
        'But the channels are broken. Bring me stones, palm wood and a few coins, and we will mend them one by one.'
      ],
      chat: ['Plant where the water will come. A wise farmer plans by the turns.', 'Stones you find in the valley; palm wood falls on the paths, or the souq sells it.', 'The falaj is patient. Be patient with it, and it will feed you.', 'In a drought the falaj still runs — slowly. Carry water wisely.']
    },
    obaid: {
      name: 'Obaid', role: 'the village blacksmith',
      chat: ['Iron for the soil, a bucket for the falaj, a good bag for the road — what will it be?', 'A good hoe saves your back. Ask any old farmer.']
    }
  };

  /* extra on-screen text */
  OD.TEXT_EXTRA = {
    journey: 'Journey',
    journeyTitle: 'The Journey of the Oasis',
    missions: 'Missions',
    starsLabel: 'Stars',
    locked: 'Finish {prev} to unlock',
    comingSoonLand: 'Coming soon',
    landDone: 'Land complete!',
    reward: 'Reward',
    missionDone: 'Mission complete: {m}',
    starDone: 'Star mission complete: {m} ★',
    levelUp: 'Level up! Farmer level {n} — {bonus}',
    level: 'Lv {n}',
    xpLabel: 'XP {xp}/{next}',
    xpMax: 'XP {xp} (max level)',
    newLand: 'A new land is open: {land}! It is on the Map.',
    toolGot: 'You got the {tool}!',
    blacksmith: 'Obaid\'s forge',
    blacksmithHello: 'Obaid: "Iron for the soil, a bucket for the falaj, a good bag for the road!"',
    toolNow: 'Now: {tool}',
    toolNext: 'Next: {tool}',
    toolMax: 'The best there is.',
    upgradeBuy: 'Buy upgrade',
    rockfall: 'Fallen rocks block the valley road. Finish The Little Farm to open it.',
    turnBoard: 'Water turns',
    turnIntro: 'Each plot drinks from the falaj during its turn. A plot only gets water once every channel on its way is repaired.',
    turnNow: 'Now: plot {p} is drinking.',
    turnNone: 'No plot is drinking now (turns run 06:00–18:00).',
    turnBlocked: 'needs repair: {s}',
    turnFlows: 'water flows',
    repairTitle: 'Repair: {s}',
    repairNeed: 'Needs {stone} stones, {wood} palm wood and {coins} coins.',
    repairFirst: 'Repair the {s} first.',
    repairDone: 'Repaired! The water reaches plot {p}.',
    repairBtn: 'Repair',
    notEnoughMat: 'Not enough materials yet.',
    materials: 'Stones {stone} · Palm wood {wood}',
    stonesGot: '+{n} stones',
    woodGot: '+{n} palm wood',
    buyStone: 'Buy 1 stone',
    buyWood: 'Buy 1 palm wood',
    palmWood: 'Palm wood (for falaj repairs)',
    khalfanTitle: 'Khalfan, keeper of the falaj',
    tabTurns: 'Water turns',
    tabMaterials: 'Materials',
    tabAdvice: 'Advice',
    turnWatered: 'The falaj watered plot {p}.',
    hintRepair: 'Repair',
    hintPress: 'Press dates', hintPalmWater: 'Water the palm', hintPollinate: 'Pollinate', hintClimb: 'Climb & harvest',
    hintBoard: 'Water turns',
    trackerTitle: '{land}',
    trackerAllDone: 'All missions done!',
    hide: 'Hide',
    show: 'Missions',
    sceneNext: 'Next',
    plotLabel: 'Plot {p}',
    signFalaj: 'North: The Falaj valley',
    signFalajSouth: 'South: The Falaj valley',
    signGrove: 'North: The old Palm Grove',
    wellLook: 'An old stone well. Face it with the watering can to fill it.',
    potsLook: 'Clay pots, cool and heavy with water.',
    toolsNowTitle: 'Your tools',
    levelTitle: 'Farmer level {n}'
  };
  Object.keys(OD.TEXT_EXTRA).forEach(function (k) { OD.TEXT[k] = OD.TEXT_EXTRA[k]; });
  Object.keys(OD.PEOPLE_EXTRA).forEach(function (k) { OD.PEOPLE[k] = OD.PEOPLE_EXTRA[k]; });
  OD.PLACES.falaj = { name: 'The Falaj' };
  OD.PLACES.grove = { name: 'The Palm Grove' };
})(window.OD);
