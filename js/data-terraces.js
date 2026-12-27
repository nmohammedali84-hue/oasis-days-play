/* Oasis Days — v4.3 "The Mountain Terraces": all numbers and texts of Land 4.
 * Logic: terraces.js. Pictures: art-terraces.js. The map: LAYOUTS.terraces in map.js (4 terraces; 1 is the lowest).
 * Figs and pomegranates are crops of the game (data-seasons.js); in the cool mountain air they fruit in every season. */
(function (OD) {
  'use strict';
  OD.TERRACES = {
    walls: { w1: { name: 'lowest', stones: 4 }, w2: { name: 'second', stones: 6 }, w3: { name: 'third', stones: 8 }, w4: { name: 'highest', stones: 10 } },
    mendDamage: 2,                 // stones for a wall the flood loosened
    mendEnergy: 6,
    trees: ['fig', 'pomegranate'],
    price: { fig: 75, pomegranate: 85 },      // Umm Suhail's saplings (dearer at the souq)
    grow: 5, fruit: 3, pick: 2,    // watered days until grown, then watered days until fruit, fruits in one pick
    tank: 40,                      // places in the rain tank: 1 waters one tree
    fill: { lightRain: 20, heavyRain: 40, fog: 14, overcast: 12 }, seep: 8,      // each morning; seep = any other day (a small spring)
    boulderEnergy: 8, boulderStones: 2,
    hiveTrees: 4, hiveDays: 3, honeyPrice: 40,
    stonePrice: 6, stonePiles: 2,
    falcon: [6, 11],               // the falcon flies between these hours
    goats: ['Zaytuna', 'Rimal', 'Fulla']
  };

  OD.PLACES.terraces = { name: 'The Mountain Terraces' };
  OD.PEOPLE.ummsuhail = { name: 'Umm Suhail', role: 'mountain farmer', chat: [
    'A wall without mortar can move a little. That is why it does not fall.',
    'Rain is a guest here. When it comes, we open every door.',
    'My goats know the weather before the clouds do.',
    'Figs and pomegranates. The mountain gives both, if you are patient.',
    'Listen in the early morning. That thin cry is the falcon, looking for her breakfast.'] };

  OD.TERRACES.INTRO = [
    ['ummsuhail', 'You climbed all this way! Welcome to the mountain. I am Umm Suhail.'],
    ['ummsuhail', 'My grandmother built these four terraces, stone on stone. The floods broke them, one after the other.'],
    ['ummsuhail', 'Mend a wall and it holds the soil again. Then its pits can carry fig and pomegranate trees.'],
    ['ummsuhail', 'The tank at the top catches the rain. Open its gate and the water finds its own way down.']
  ];
  OD.TERRACES.NEWS = [['saeed', 'The path behind the Palm Grove is clear! It climbs to the Mountain Terraces, where the air is cool.'], ['saeed', 'Umm Suhail farms there all alone. She could use strong hands.']];

  var T = {
    signTerraces: 'North: The Mountain Terraces', signTerracesSouth: 'South: The Palm Grove',
    groveRoad: 'Fallen rocks block the road to the palms. Finish The Falaj to open it.',
    mountainRoad: 'Fallen rocks block the mountain path. Finish The Palm Grove to open it.',
    hintMend: 'Mend the wall', hintPitPlant: 'Plant a tree', hintPitPick: 'Pick fruit', hintPitWater: 'Water the tree', hintSluice: 'Open the gate',
    hintBoulder: 'Break the boulder', hintLogHive: 'Take honey', hintLookout: 'Look out', hintGoat: 'Pat the goat', trackTerraces: 'Echo of the Peaks'
  };
  Object.keys(T).forEach(function (k) { OD.TEXT[k] = T[k]; });

  OD.LANDS = OD.LANDS.map(function (l) {
    if (l.id !== 'terraces') return l;
    return { id: 'terraces', name: 'The Mountain Terraces', mood: 'Cool air, stone walls and rain that runs down by itself.', color: '#a9b4c2', places: ['terraces'],
      missions: [
        { id: 'terWalls', text: 'Mend 3 terrace walls with stones', check: 'terWalls', goal: 3 },
        { id: 'terPlant', text: 'Plant 6 fig or pomegranate trees on the terraces', stat: 'terracePlanted', goal: 6, abs: true },
        { id: 'terGate', text: 'Open the gate of the rain tank on 3 days', stat: 'terraceGates', goal: 3, abs: true },
        { id: 'terWadi', text: 'Break the 3 boulders in the wadi', check: 'terWadi', goal: 3 },
        { id: 'terFruit', text: 'Pick 20 mountain fruits', stat: 'mountainFruit', goal: 20, abs: true }
      ],
      stars: [
        { id: 'terAll', text: 'Mend all 4 terrace walls', check: 'terWalls', goal: 4 },
        { id: 'terHoney', text: 'Take 5 jars of mountain honey', stat: 'mountainHoney', goal: 5, abs: true },
        { id: 'terFalcon', text: 'See the falcon from the lookout on 3 days', stat: 'falconDays', goal: 3, abs: true }
      ],
      reward: { coins: 300, text: '300 coins and a place at Umm Suhail\'s table.' },
      scene: [
        ['ummsuhail', 'Do you hear it? Water going down, step by step. I have not heard that since I was a girl.'],
        ['khalfan', 'In the valley we share the water by the hour. Up here the mountain does it alone. I must learn from this.'],
        ['hessa', 'I can see the terraces from our house, Baba! Green lines on the mountain!'],
        ['ummsuhail', 'My grandmother\'s walls stand again. Take some figs home, my child, and come back before the next rain.']
      ] };
  });
  OD.STAT_LIST = OD.STAT_LIST.concat(['terracePlanted', 'terraceGates', 'mountainFruit', 'mountainHoney', 'falconDays']);
})(window.OD);
