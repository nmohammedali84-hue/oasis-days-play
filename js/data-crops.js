/* Oasis Days — v1.8.2 "More Seeds": 28 more crops and fruit trees, true to the UAE seasons.
 * Each crop: seedPrice, sellPrice, stageDays (watered days for stage 1, 2, 3 — the last stage is
 * ripe), regrow (days until it gives again after a harvest; 0 = harvested once), seasons (when
 * it grows; out of season it waits), look (colours for the old code-drawn fallback).
 * Trees grow all year and only fruit in fruitSeasons. The pictures (4 growth stages, the seed
 * packet and the harvest icon) are drawn by tools/sprites/crops.js.
 *
 * Balance: a crop harvested once earns about 4-6 coins per watered day after the seed cost
 * (like carrots 6, onions 5.5, melons 5.3); crops that regrow sell for less each time but give
 * again every 2 days (like tomatoes and cucumbers). See HOW_TO_EDIT.txt. */
(function (OD) {
  'use strict';
  function L(style, leaf, fruit) { return { style: style, leaf: leaf, fruit: fruit }; }
  var NEW = {
    /* ---- winter (the main growing season) ---- */
    cabbage: { seedPrice: 12, sellPrice: 48, stageDays: [2, 2, 2], regrow: 0, name: 'Cabbage', plural: 'cabbages', seed: 'Cabbage seeds', color: '#8ec96a', look: L('bush', '#5fa84a', '#b4dc74'), seasons: ['winter'] },
    cauliflower: { seedPrice: 15, sellPrice: 55, stageDays: [2, 2, 3], regrow: 0, name: 'Cauliflower', plural: 'cauliflowers', seed: 'Cauliflower seeds', color: '#efe6cf', look: L('bush', '#4f9a40', '#fdebcc'), seasons: ['winter'] },
    broccoli: { seedPrice: 14, sellPrice: 26, stageDays: [1, 2, 2], regrow: 2, name: 'Broccoli', plural: 'broccoli', seed: 'Broccoli seeds', color: '#36703a', look: L('bush', '#4f9a40', '#36703a'), seasons: ['winter'] },
    radish: { seedPrice: 5, sellPrice: 18, stageDays: [1, 1, 1], regrow: 0, name: 'Radish', plural: 'radishes', seed: 'Radish seeds', color: '#d8466a', look: L('bush', '#63a845', '#d8466a'), seasons: ['winter'] },
    beetroot: { seedPrice: 8, sellPrice: 30, stageDays: [1, 2, 1], regrow: 0, name: 'Beetroot', plural: 'beetroots', seed: 'Beetroot seeds', color: '#85292c', look: L('bush', '#63a845', '#85292c'), seasons: ['winter'] },
    spinach: { seedPrice: 5, sellPrice: 12, stageDays: [1, 1, 1], regrow: 2, name: 'Spinach', plural: 'spinach', seed: 'Spinach seeds', color: '#36703a', look: L('bush', '#36703a', '#63a845'), seasons: ['winter'] },
    coriander: { seedPrice: 4, sellPrice: 10, stageDays: [1, 1, 1], regrow: 2, name: 'Coriander', plural: 'coriander', seed: 'Coriander seeds', color: '#63a845', look: L('bush', '#63a845', '#b4dc74'), seasons: ['winter'] },
    parsley: { seedPrice: 4, sellPrice: 10, stageDays: [1, 1, 1], regrow: 2, name: 'Parsley', plural: 'parsley', seed: 'Parsley seeds', color: '#36703a', look: L('bush', '#36703a', '#63a845'), seasons: ['winter'] },
    garlic: { seedPrice: 10, sellPrice: 42, stageDays: [2, 2, 2], regrow: 0, name: 'Garlic', plural: 'garlic', seed: 'Garlic cloves', color: '#f4d2a6', look: L('bush', '#7ab84a', '#fdebcc'), seasons: ['winter'] },
    peas: { seedPrice: 10, sellPrice: 15, stageDays: [1, 2, 1], regrow: 2, name: 'Peas', plural: 'peas', seed: 'Pea seeds', color: '#63a845', look: L('stake', '#4f9a40', '#b4dc74'), seasons: ['winter'] },
    /* ---- spring (warm days) ---- */
    cantaloupe: { seedPrice: 28, sellPrice: 58, stageDays: [2, 2, 2], regrow: 0, name: 'Cantaloupe', plural: 'cantaloupes', seed: 'Cantaloupe seeds', color: '#e6b484', look: L('vine', '#5aa840', '#e6b484'), seasons: ['spring'] },
    bellPepper: { seedPrice: 14, sellPrice: 19, stageDays: [1, 2, 2], regrow: 2, name: 'Bell pepper', plural: 'bell peppers', seed: 'Bell pepper seeds', color: '#dca63e', look: L('stake', '#4f9a40', '#f4d679'), seasons: ['spring'] },
    chili: { seedPrice: 10, sellPrice: 14, stageDays: [1, 2, 1], regrow: 2, name: 'Chili', plural: 'chilies', seed: 'Chili seeds', color: '#c4463a', look: L('stake', '#4f9a40', '#c4463a'), seasons: ['spring'] },
    sweetCorn: { seedPrice: 12, sellPrice: 40, stageDays: [2, 2, 1], regrow: 0, name: 'Sweet corn', plural: 'sweet corn', seed: 'Sweet corn seeds', color: '#f4d679', look: L('stake', '#63a845', '#f4d679'), seasons: ['spring'] },
    sunflower: { seedPrice: 10, sellPrice: 36, stageDays: [2, 2, 1], regrow: 0, name: 'Sunflower', plural: 'sunflower seeds', seed: 'Sunflower seeds (to plant)', color: '#dca63e', look: L('stake', '#63a845', '#f4d679'), seasons: ['spring'], sellsSeeds: true },
    beans: { seedPrice: 9, sellPrice: 14, stageDays: [1, 2, 1], regrow: 2, name: 'Broad beans (ful)', plural: 'broad beans', seed: 'Broad bean seeds', color: '#63a845', look: L('stake', '#4f9a40', '#63a845'), seasons: ['spring'] },
    /* ---- summer (Qaiz, the great heat) ---- */
    bottleGourd: { seedPrice: 15, sellPrice: 24, stageDays: [1, 2, 2], regrow: 2, name: 'Bottle gourd', plural: 'bottle gourds', seed: 'Bottle gourd seeds', color: '#b4dc74', look: L('vine', '#5aa840', '#b4dc74'), seasons: ['summer'] },
    luffa: { seedPrice: 12, sellPrice: 20, stageDays: [1, 2, 2], regrow: 2, name: 'Luffa', plural: 'luffas', seed: 'Luffa seeds', color: '#63a845', look: L('vine', '#4f9a40', '#63a845'), seasons: ['summer'] },
    sorghum: { seedPrice: 6, sellPrice: 10, stageDays: [1, 1, 2], regrow: 2, feed: true, name: 'Sorghum', plural: 'sorghum', seed: 'Sorghum seeds', color: '#c4463a', look: L('stake', '#63a845', '#c4463a'), seasons: ['summer'], animalFeed: true },
    /* ---- autumn (Safari, the planting season starts) ---- */
    potato: { seedPrice: 10, sellPrice: 38, stageDays: [1, 2, 2], regrow: 0, name: 'Potato', plural: 'potatoes', seed: 'Seed potatoes', color: '#cf9260', look: L('bush', '#63a845', '#cf9260'), seasons: ['autumn'] },
    chard: { seedPrice: 5, sellPrice: 13, stageDays: [1, 1, 1], regrow: 2, name: 'Chard', plural: 'chard', seed: 'Chard seeds', color: '#c4463a', look: L('bush', '#36703a', '#c4463a'), seasons: ['autumn'] },
    squash: { seedPrice: 18, sellPrice: 50, stageDays: [2, 2, 2], regrow: 0, name: 'Squash', plural: 'squashes', seed: 'Squash seeds', color: '#dca63e', look: L('vine', '#5aa840', '#dca63e'), seasons: ['autumn'] },
    greenBeans: { seedPrice: 9, sellPrice: 15, stageDays: [1, 2, 1], regrow: 2, name: 'Green beans', plural: 'green beans', seed: 'Green bean seeds', color: '#36703a', look: L('stake', '#4f9a40', '#36703a'), seasons: ['autumn'] },
    /* ---- fruit trees: they live all year and fruit only in their season ---- */
    lemon: { seedPrice: 90, sellPrice: 20, stageDays: [3, 3, 4], regrow: 3, tree: true, tough: true, name: 'Lemon', plural: 'lemons', seed: 'Lemon sapling', color: '#f4d679', look: L('tree', '#36703a', '#f4d679'), fruitSeasons: ['winter'] },
    lime: { seedPrice: 80, sellPrice: 9, stageDays: [3, 3, 3], regrow: 2, tree: true, tough: true, name: 'Lime (loomi)', plural: 'limes', seed: 'Lime sapling', color: '#63a845', look: L('tree', '#36703a', '#b4dc74'), fruitSeasons: ['winter', 'spring', 'summer', 'autumn'], small: true },
    guava: { seedPrice: 100, sellPrice: 26, stageDays: [3, 3, 4], regrow: 3, tree: true, tough: true, name: 'Guava', plural: 'guavas', seed: 'Guava sapling', color: '#b4dc74', look: L('tree', '#4a8a3a', '#b4dc74'), fruitSeasons: ['autumn'] },
    banana: { seedPrice: 110, sellPrice: 30, stageDays: [3, 3, 4], regrow: 3, tree: true, tough: true, name: 'Banana', plural: 'bananas', seed: 'Banana sucker', color: '#f4d679', look: L('tree', '#63a845', '#f4d679'), fruitSeasons: ['summer'] },
    papaya: { seedPrice: 95, sellPrice: 28, stageDays: [3, 3, 3], regrow: 3, tree: true, tough: true, name: 'Papaya', plural: 'papayas', seed: 'Papaya seedling', color: '#ec8a5a', look: L('tree', '#36703a', '#ec8a5a'), fruitSeasons: ['summer'] }
  };
  Object.keys(NEW).forEach(function (id) { NEW[id].id = id; OD.CROPS[id] = NEW[id]; });
  /* eggplant also grows in the summer heat (it still grows in autumn as before) */
  OD.CROPS.eggplant.seasons = ['summer', 'autumn'];
  OD.CROP_ORDER = Object.keys(OD.CROPS);

  /* which seeds the souq sells: this season's and next season's (saplings any time);
   * Rashid's caravan sometimes brings seeds from other seasons (OD.RARE_SEEDS) */
  OD.SEED_SHOP = { seasonsAhead: 1, saplingsAlways: true };
  OD.RARE_SEEDS = { perVisit: 2, packet: 4, priceFactor: 1.5 }; // 2 kinds a visit (they change every week), 4 seeds each, 1.5 x the seed price
  /* the seed pouch (one slot in the item bar; Tab or a second press opens it) */
  OD.SEED_POUCH = { key: 'Tab' };

  /* v4.1 "Garden Beds" (js/beds.js): the fields are divided into beds of about size x size tiles.
   * A FULL tidy bed (every tile planted with its own crop) picked all at once gives bonusExtra more
   * crops every bonusEvery-th time. Changing size moves the beds (and their signs) on every farm. */
  OD.BEDS = { size: 3, bonusEvery: 3, bonusExtra: 1 };

  /* v4.2 "Good Soil" (js/soil.js): 0 Tired, 1 Normal, 2 Good, 3 Rich.
   * goodEvery: Good soil gives +1 crop for every 2nd bed's worth of plants picked (Rich: for every one).
   * tiredDays: extra days a new crop needs in Tired soil. The pit: pitManure + pitGreens -> 1 compost after pitDays. */
  OD.SOIL = {
    names: ['Tired', 'Normal', 'Good', 'Rich'],
    says: ['New crops need 1 more day', 'Nothing extra, nothing lost', '+1 crop every 2nd time you pick the whole bed', '+1 crop every time you pick the whole bed'],
    colors: ['#b98d5e', '#7c4f31', '#623a22', '#452417'],
    goodEvery: 2, tiredDays: 1, pitManure: 2, pitGreens: 3, pitDays: 3, greensMax: 30,
    kinds: { leafy: 'leafy', fruit: 'fruit', root: 'root', beans: 'bean', grain: 'grain' },
    family: {}
  };
  /* the kind of every crop: changing the kind each season is what makes the soil richer (fruit trees have none) */
  var KINDS = {
    leafy: ['mint', 'cabbage', 'cauliflower', 'broccoli', 'spinach', 'coriander', 'parsley', 'chard', 'lettuce'],
    fruit: ['tomato', 'cucumber', 'watermelon', 'melon', 'okra', 'eggplant', 'pepper', 'pumpkin', 'cantaloupe', 'bellPepper', 'chili', 'bottleGourd', 'luffa', 'squash', 'strawberry', 'zucchini'],
    root: ['carrot', 'onion', 'radish', 'beetroot', 'garlic', 'potato', 'sweetPotato'],
    beans: ['alfalfa', 'peas', 'beans', 'greenBeans'],
    grain: ['sweetCorn', 'sunflower', 'sorghum']
  };
  Object.keys(KINDS).forEach(function (k) { KINDS[k].forEach(function (c) { if (OD.CROPS[c]) OD.SOIL.family[c] = k; }); });

  var TXT = {
    bedFirst: 'This bed is for {crops} now. Keep one crop per bed to water and pick the whole bed at once.',
    bedSet: 'This bed is for {crops} now.',
    bedMixed: 'A mixed bed: it is the {crop} bed. With two crops it is watered and picked one plant at a time.',
    bedCleared: 'The bed\'s sign is wiped clean. The next seed you plant here chooses its crop.',
    bedWatered: 'You watered the whole bed: {n} plants.',
    bedWaterEmpty: 'You watered {n} plants of the bed. The can is empty: refill it at the water.',
    bedWaterTired: 'You watered {n} plants of the bed. You are too tired to water the rest.',
    bedPicked: 'You picked the whole bed: {n} {crops}.',
    bedPickedStore: 'You picked the whole bed: {n} {crops} (your bag is full, so some went to the storehouse).',
    bedPickTired: 'You picked {n} {crops}. You are too tired to pick the rest of the bed.',
    bedBonusFirst: 'A full, tidy bed! Every {nth} time you pick a whole full bed of one crop at once, you get {n} extra {crop}.',
    bedBonus: 'Tidy bed bonus: +{n} {crop}!',
    soilUp: 'A different kind of crop this season: the soil of this bed is now {level}!',
    soilDown: '{crop} here two seasons in a row: the soil is now {level}. Another kind of crop would bring it back.',
    soilLook: '{level} soil. Last crop: {crop}. {when}, a {other} crop makes it richer.',
    soilLookNew: '{level} soil. Fill at least half of this bed with a different kind of crop each season to make it richer.',
    soilLookRich: '{level} soil, dark and crumbly: +1 crop every time you pick the whole bed.',
    soilBonus: '{level} soil gives a little more: +1 {crop}!',
    soilSeason: 'A new season: fill at least half of a bed with a different kind of crop and its soil gets richer.',
    pitFilled: 'The pit is full. In {n} days it will be compost.', compostGot: '+1 compost! Choose it in the item bar and use it on a bed.',
    noCompost: 'No compost. Make some in the compost pit by the camel shelter.', compostWhere: 'Compost goes on a bed of your farm\'s fields.',
    compostRich: 'This soil is already rich. Keep the compost for another bed.', compostOnce: 'This bed already had compost this season.',
    compostUsed: 'You work the compost in: the soil of this bed is now {level}!',
    hintPit: 'Compost pit', hintCompost: 'Take compost', hintFeedSoil: 'Add compost', hintPlantUp: 'Plant (richer soil)', hintPlantDown: 'Plant (tires the soil)',
    compostItem: 'Compost', toolCompost: 'Compost — use it on a bed: its soil becomes one step richer (once a season for each bed).',
    seedPouch: 'Seed pouch', pouchTitle: 'Seed pouch', pouchEmpty: 'Your seed pouch is empty. Buy seeds at Uncle Saeed\'s stall.',
    pouchInSeason: 'Grows now', pouchHint: 'Choose a seed. Tab (or pressing the pouch again) opens this.', pouchTrees: 'Saplings',
    seedPick: 'Seeds: {seed} ({n}) — Tab or press 4 again for the seed pouch',
    shopSeasonNote: 'Seeds of {now} and {next}. Saplings any time. Rashid sometimes brings seeds of other seasons.',
    rareSeedsName: '{seed} (rare, out of season)', rareSeedsDesc: '{n} seeds from far away. They grow in {list}.'
  };
  Object.keys(TXT).forEach(function (k) { OD.TEXT[k] = TXT[k]; });
})(window.OD);
