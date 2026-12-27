/* Oasis Days — v1.5 "Sky, Seasons & Clock" data: the four seasons (14 days each, true to
 * the UAE), weather chances per season, clouds and wind for each weather, the light of the
 * day (one smooth curve that follows the game clock), seasonal crops and fruit trees, and
 * seasonal prices. Logic: seasons.js (calendar, weather, wind, growth rules) and life.js
 * (how light, clouds and weather look). See HOW_TO_EDIT.txt. */
(function (OD) {
  'use strict';

  /* ---------- the four seasons ---------- */
  OD.SEASON_DAYS = 14;
  OD.SEASON_TALK_CHANCE = 0.35;   // how often a villager talks about the season (always in its first 3 days)
  OD.SEASONS = [
    { id: 'winter', name: 'Winter', note: 'Mild days — the main growing season. Most rain and morning fog.',
      saeed: 'Winter is here, young farmer! The air is soft and cool — the best time of the whole year to grow. Plant tomatoes, cucumbers, carrots, onions, lettuce, mint and strawberries.',
      talk: ['Ah, winter! Even the camels smile when the mornings are cool.', 'Morning fog on the fields — the old people call it the desert\'s blanket.', 'Plant now, while the sun is gentle. Summer comes quickly.'] },
    { id: 'spring', name: 'Spring', note: 'Warm days, windy afternoons. Date palms flower — time to pollinate. Melons love it.',
      saeed: 'Spring has come! The date palms are flowering — climb up and pollinate them for a richer harvest. Melons, watermelons and zucchini will love the warm days.',
      talk: ['Did you pollinate your palms? The flowers will not wait!', 'Spring winds carry dust in the afternoon. Cover your face, child.', 'Melons in spring are sweeter than honey.'] },
    { id: 'summer', name: 'Summer (Qaiz)', note: 'Very hot and humid. Rutab dates ripen; mango and fig trees fruit; okra grows. Little else.',
      saeed: 'Qaiz has arrived — the great heat! Rest at noon, water early and late. But rejoice: the rutab dates are ripening, and the mango and fig trees will soon be heavy with fruit.',
      talk: ['The heat of Qaiz! Work at dawn, rest at noon — that is the wisdom.', 'Rutab! Fresh soft dates — there is nothing sweeter in all the world.', 'Even the lizards hide from this sun.'] },
    { id: 'autumn', name: 'Autumn (Safari)', note: 'Cooling down. The planting season starts: pumpkin, sweet potato, eggplant, pepper, alfalfa. Pomegranates fruit. Best time to plant trees.',
      saeed: 'Safari begins — the heat is breaking at last! This is the time to plant again: pumpkins, sweet potatoes, eggplant, peppers and alfalfa. And plant your new trees now, while the earth is warm.',
      talk: ['The nights are cooler already. Can you feel Safari in the air?', 'Plant your trees now — they will thank you for years.', 'Pomegranates! Red as the sunset, sweet as a good friend.'] }
  ];

  /* ---------- weather: the old ids are kept so old saves still work ----------
   * sunny = Clear, heavyRain = Thunderstorm, hot = Hot & humid. Drought is no longer rolled
   * (old saves with a drought day become Hot & humid).
   *   cover: how much of the sky is cloud (0..1) — rain only falls with cover >= 0.85
   *   dim:   the colour the light is multiplied by (never dark: a rainy noon stays bright)
   *   wind:  0 calm (a gentle sway), 1 breeze, 2 strong */
  var MORE = {
    partly: { name: 'Partly cloudy', hazard: false, today: 'Clouds are drifting over the oasis today, with plenty of sun between them.', tomorrow: 'Tomorrow some clouds will wander by, but the sun will peek through.' },
    overcast: { name: 'Overcast', hazard: false, today: 'A grey sky today, but no rain in it — a cool day for working.', tomorrow: 'Tomorrow the sky will be grey and quiet, I think, without rain.' },
    windy: { name: 'Windy', hazard: false, today: 'A strong wind today — dust is blowing. Tie down anything loose!', tomorrow: 'I feel the wind rising. Tomorrow will be windy and dusty.' },
    fog: { name: 'Morning fog', hazard: false, today: 'Fog lies on the fields this morning. It will lift by ten o\'clock.', tomorrow: 'Tomorrow morning there may be fog — it will lift by mid-morning.' }
  };
  Object.keys(MORE).forEach(function (k) { OD.WEATHER[k] = MORE[k]; });
  OD.WEATHER.sunny.name = 'Clear';
  OD.WEATHER.heavyRain.name = 'Thunderstorm';
  OD.WEATHER.heavyRain.today = 'A thunderstorm today! Dark clouds, lightning and heavy rain. The low rows beside the falaj may flood tonight — dig drainage ditches on the sand next to them.';
  OD.WEATHER.heavyRain.tomorrow = 'Dark clouds sit on the mountains. A thunderstorm may come tomorrow — think of drainage ditches.';
  OD.WEATHER.hot.name = 'Hot & humid';
  OD.WEATHER.hot.today = 'Hot and humid today — the air is heavy. Water your crops in the morning and again after noon, or they will thirst.';
  OD.WEATHER.lightRain.today = 'Grey clouds and a gentle rain today — the sky waters your crops for you.';
  OD.WEATHER.drought.name = 'Hot & humid';
  OD.WEATHER_ORDER = ['sunny', 'partly', 'overcast', 'lightRain', 'heavyRain', 'windy', 'fog', 'sandstorm', 'hot'];
  OD.SKY = {
    sunny: { cover: 0.05, dim: [255, 255, 255], wind: 0 },
    partly: { cover: 0.35, dim: [253, 253, 253], wind: 1 },
    overcast: { cover: 0.9, dim: [236, 238, 244], wind: 1 },
    lightRain: { cover: 0.95, dim: [222, 226, 236], wind: 1 },
    heavyRain: { cover: 1, dim: [202, 207, 222], wind: 2, dark: true },
    windy: { cover: 0.15, dim: [252, 250, 246], wind: 2 },
    fog: { cover: 0.1, dim: [244, 244, 246], wind: 0 },
    sandstorm: { cover: 0, dim: [250, 244, 232], wind: 2 },
    hot: { cover: 0.05, dim: [255, 252, 244], wind: 0 },
    drought: { cover: 0, dim: [255, 252, 244], wind: 0 }
  };
  /* chance weights for each season (they need not add up to 100) */
  OD.SEASON_WEATHER = {
    winter: { sunny: 30, partly: 20, overcast: 12, lightRain: 15, heavyRain: 6, windy: 4, fog: 12, sandstorm: 1, hot: 0 },
    spring: { sunny: 34, partly: 18, overcast: 5, lightRain: 3, heavyRain: 1, windy: 16, fog: 3, sandstorm: 9, hot: 8 },
    summer: { sunny: 30, partly: 10, overcast: 3, lightRain: 1, heavyRain: 1, windy: 10, fog: 2, sandstorm: 8, hot: 36 },
    autumn: { sunny: 52, partly: 20, overcast: 6, lightRain: 5, heavyRain: 2, windy: 5, fog: 5, sandstorm: 2, hot: 3 }
  };

  /* ---------- the light of the day (minute -> colour the picture is multiplied by) ----------
   * 05:30-07:00 dawn and sunrise, 07:00-17:00 full daylight (white), 17:00-19:00 golden
   * sunset, 19:00-05:30 night. In between the colours blend smoothly. */
  // v1.9.1 "Oasis Art Upgrade": a warmer morning (until 08:00) and evening, a cooler blue night
  OD.LIGHT_KEYS = [
    [0, [56, 72, 150]], [330, [58, 74, 152]], [365, [146, 120, 168]], [395, [244, 184, 150]], [420, [255, 236, 212]], [480, [255, 255, 255]],
    [1020, [255, 255, 255]], [1050, [255, 232, 190]], [1080, [255, 200, 140]], [1110, [246, 156, 112]], [1140, [132, 110, 168]], [1200, [72, 90, 160]], [1560, [56, 72, 150]]
  ];
  OD.SUN_HOURS = { rise: 5.5, set: 19 };       // the top-bar shows the sun between these hours, the moon otherwise

  /* ---------- seasonal crops and fruit trees ----------
   * seasons: when the crop grows (out of season it waits). Trees grow all year and only
   * fruit in fruitSeasons. pollinate: in that season the tree can be pollinated by hand
   * (press Use on it) for a double harvest. */
  var NEW_CROPS = {
    cucumber: { seedPrice: 12, sellPrice: 15, stageDays: [1, 1, 2], regrow: 2, name: 'Cucumber', plural: 'cucumbers', seed: 'Cucumber seeds', color: '#5aa840', look: { style: 'vine', leaf: '#4f9a40', fruit: '#6fbf4a' } },     // v4.1: climbs a trellis (tools/sprites/crops.js); 15 coins (was 16): it grows in 3 seasons
    carrot: { seedPrice: 10, sellPrice: 40, stageDays: [1, 2, 2], regrow: 0, name: 'Carrot', plural: 'carrots', seed: 'Carrot seeds', color: '#e8862a', look: { style: 'bush', leaf: '#5fae45', fruit: '#e8862a' } },
    onion: { seedPrice: 8, sellPrice: 30, stageDays: [1, 2, 1], regrow: 0, name: 'Onion', plural: 'onions', seed: 'Onion sets', color: '#c88aa8', look: { style: 'bush', leaf: '#7ab84a', fruit: '#d8a0b8' } },
    lettuce: { seedPrice: 6, sellPrice: 20, stageDays: [1, 1, 1], regrow: 0, name: 'Lettuce', plural: 'lettuces', seed: 'Lettuce seeds', color: '#8fd45a', look: { style: 'bush', leaf: '#8fd45a', fruit: '#b8ec7a' } },
    strawberry: { seedPrice: 25, sellPrice: 22, stageDays: [1, 2, 2], regrow: 2, name: 'Strawberry', plural: 'strawberries', seed: 'Strawberry runners', color: '#e03a4a', look: { style: 'bush', leaf: '#4f9a40', fruit: '#e03a4a' } },
    melon: { seedPrice: 30, sellPrice: 62, stageDays: [2, 2, 2], regrow: 0, name: 'Melon', plural: 'melons', seed: 'Melon seeds', color: '#e8c060', look: { style: 'vine', leaf: '#5aa840', fruit: '#e8c060' } },
    zucchini: { seedPrice: 14, sellPrice: 18, stageDays: [1, 2, 1], regrow: 2, name: 'Zucchini', plural: 'zucchini', seed: 'Zucchini seeds', color: '#3f8a3a', look: { style: 'vine', leaf: '#4f9a40', fruit: '#3f8a3a' } },
    pumpkin: { seedPrice: 25, sellPrice: 72, stageDays: [2, 2, 2], regrow: 0, name: 'Pumpkin', plural: 'pumpkins', seed: 'Pumpkin seeds', color: '#e07a20', look: { style: 'vine', leaf: '#5aa840', fruit: '#e07a20' } },
    sweetPotato: { seedPrice: 12, sellPrice: 45, stageDays: [1, 2, 2], regrow: 0, name: 'Sweet potato', plural: 'sweet potatoes', seed: 'Sweet potato slips', color: '#b8584a', look: { style: 'bush', leaf: '#6aa848', fruit: '#b8584a' } },
    eggplant: { seedPrice: 15, sellPrice: 21, stageDays: [1, 2, 2], regrow: 2, name: 'Eggplant', plural: 'eggplants', seed: 'Eggplant seeds', color: '#6a3a8a', look: { style: 'stake', leaf: '#4f9a40', fruit: '#6a3a8a' } },
    pepper: { seedPrice: 12, sellPrice: 17, stageDays: [1, 2, 1], regrow: 2, name: 'Pepper', plural: 'peppers', seed: 'Pepper seeds', color: '#d83a2a', look: { style: 'stake', leaf: '#4f9a40', fruit: '#d83a2a' } },
    mango: { seedPrice: 120, sellPrice: 32, stageDays: [4, 4, 4], regrow: 3, tree: true, tough: true, name: 'Mango', plural: 'mangoes', seed: 'Mango sapling', color: '#f0a830', look: { style: 'tree', leaf: '#3f7a35', fruit: '#f0a830' } },
    fig: { seedPrice: 90, sellPrice: 24, stageDays: [3, 3, 4], regrow: 3, tree: true, tough: true, name: 'Fig', plural: 'figs', seed: 'Fig sapling', color: '#7a4a6a', look: { style: 'tree', leaf: '#5a8a3a', fruit: '#7a4a6a' } },
    pomegranate: { seedPrice: 100, sellPrice: 28, stageDays: [3, 3, 4], regrow: 3, tree: true, tough: true, name: 'Pomegranate', plural: 'pomegranates', seed: 'Pomegranate sapling', color: '#c8283a', look: { style: 'tree', leaf: '#4a8a3a', fruit: '#c8283a' } }
  };
  Object.keys(NEW_CROPS).forEach(function (id) { NEW_CROPS[id].id = id; OD.CROPS[id] = NEW_CROPS[id]; });
  /* okra is the summer crop: sold at the souq now (it was a rare seed from Rashid before v1.5) */
  OD.CROPS.okra.rare = false; OD.CROPS.okra.seed = 'Okra seeds'; OD.CROPS.okra.seedPrice = 10; OD.CROPS.okra.sellPrice = 20;
  /* when each crop grows (trees: when they fruit) */
  var SEASONS_OF = {
    mint: ['winter', 'spring'], tomato: ['winter'], cucumber: ['winter', 'spring', 'autumn'], carrot: ['winter'], onion: ['winter'], lettuce: ['winter'], strawberry: ['winter'],
    watermelon: ['spring'], melon: ['spring'], zucchini: ['spring'],
    okra: ['summer'],
    pumpkin: ['autumn'], sweetPotato: ['autumn'], eggplant: ['autumn'], pepper: ['autumn'], alfalfa: ['autumn', 'winter', 'spring']
  };
  Object.keys(SEASONS_OF).forEach(function (k) { OD.CROPS[k].seasons = SEASONS_OF[k]; });
  OD.CROPS.dates.tree = true; OD.CROPS.dates.fruitSeasons = ['summer']; OD.CROPS.dates.pollinate = 'spring'; OD.CROPS.dates.name = 'Dates (rutab)';
  OD.CROPS.mango.fruitSeasons = ['summer']; OD.CROPS.fig.fruitSeasons = ['summer']; OD.CROPS.pomegranate.fruitSeasons = ['autumn'];
  OD.TREE_PLANTING_SEASON = 'autumn';      // saplings are 20% cheaper in autumn
  OD.CROP_ORDER = Object.keys(OD.CROPS);

  /* ---------- seasonal prices ----------
   * Seeds of the current season cost the normal price; seeds bought out of season cost more
   * (they would wait in the ground). Selling: crops sell for a little more out of their season. */
  OD.SEASON_PRICES = { seedOutOfSeason: 1.3, sellOutOfSeason: 1.25, saplingInAutumn: 0.8 };
  /* seasonal goods at the souq (multiplies the price; < 1 = cheaper) */
  OD.SEASON_GOODS = {
    winter: { honey: 0.8, ghee: 0.9 }, spring: { saffron: 0.85, thread: 0.75 },
    summer: { fish: 0.8, flour: 1.1 }, autumn: { wheat: 0.8, honey: 1.1 }
  };

  /* ---------- the one seed slot in the item bar (every crop is chosen inside it) ---------- */
  OD.HOTBAR = [{ id: 'hoe', kind: 'tool' }, { id: 'can', kind: 'tool' }, { id: 'manure', kind: 'manure' },
    { kind: 'seed', get id() { var s = OD.Game && OD.Game.state; return (s && OD.CROPS[s.seedType]) ? s.seedType : 'mint'; } }]
    .concat(Object.keys(OD.FOODS).map(function (id) { return { id: id, kind: 'food' }; }));
  OD.SEED_SLOT = 3;
  /* where an item sits in the bar (every seed is in the one seed slot); this only looks */
  OD.slotIndex = function (id) {
    if (OD.CROPS[id]) return OD.SEED_SLOT;
    for (var i = 0; i < OD.HOTBAR.length; i++) if (OD.HOTBAR[i].id === id) return i;
    return -1;
  };
  /* choose a kind of seed for the seed slot (the next press of the seed slot keeps it) */
  OD.chooseSeed = function (id) {
    var s = OD.Game && OD.Game.state;
    if (s && OD.CROPS[id]) { s.seedType = id; OD.seedChosen = true; }
  };

  var TXT = {
    seasonDay: '{season}, day {d}',
    seasonBanner: '{season} has come',
    outOfSeason: '{crop} grows in {list}. It will not grow now ({season}) — plant anyway?',
    outOfSeasonBuy: '{crop} grows in {list}. Bought now, it would wait in the ground until then. Buy anyway?',
    plantAnyway: 'Yes, plant it', buyAnyway: 'Yes, buy it', notNow: 'No',
    waitingSeason: 'Resting until {list}',
    pollinated: 'You pollinate the palm flowers by hand. Double harvest this summer!',
    realTime: 'Match my real time (UAE)',
    realTimeNote: 'When on, the game clock follows the real time in the UAE (Asia/Dubai). The day still changes when you sleep.',
    renameTitle: 'Names',
    renameSaved: 'Names saved',
    seedPick: 'Seeds: {seed} ({n}) — press 4 again to change'
  };
  Object.keys(TXT).forEach(function (k) { OD.TEXT[k] = TXT[k]; });
})(window.OD);
