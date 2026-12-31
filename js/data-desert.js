/* Oasis Days — v5.4 "Desert Trips": all numbers, texts and maps of the three far places.
 * Logic: desert.js. Pictures: art-desert.js. The trail post stands on the Oasis Path (a spot, not a map letter).
 * Map letters of these three maps only:  W the buried well (2x2)   c the camp place   b an old broken wall */
(function (OD) {
  'use strict';
  OD.DESERT = {
    openDay: 7, post: { area: 'path', x: 13, y: 1 }, ride: 60, lastHour: 20,      // one trip a day, out by 20:00
    campHour: 18, campWood: 1,
    wellDigs: 3, digEnergy: 3, wellCoins: 60, wellXp: 30,
    truffle: { price: 30, dry: 1, rain: 6, rainDays: 3, xp: 3 },                   // truffles: many on the 3 days after rain
    finds: 2, again: 25, wood: 2,                                                  // old things in the sand on each trip; coins for one you have already
    watch: { near: 62, shy: 26, secs: 2.5 },                                       // stand still this close (pixels) for this long and the animal is in your journal
    order: ['dunes', 'plain', 'ruins'],
    lands: {
      dunes: { name: 'The Red Dunes', about: 'Tall red sand that hums in the wind.', animal: 'fox', color: '#d98a52',
        finds: ['rose', 'bead', 'bell', 'shell'] },
      plain: { name: 'The White Plain', about: 'A dry lake, as flat and white as paper.', animal: 'oryx', color: '#eee6d6',
        finds: ['fossil', 'flint', 'skystone', 'egg'] },
      ruins: { name: 'The Old Caravan Stop', about: 'Broken walls where travellers slept long ago.', animal: 'hedgehog', color: '#b48c66',
        finds: ['lamp', 'coin', 'ring', 'compass'] }
    },
    things: {
      rose: { name: 'Desert rose', text: 'Not a flower but a crystal. Sand and water made its petals.' },
      bead: { name: 'Blue glass bead', text: 'It fell from a necklace, long ago.' },
      bell: { name: 'Little camel bell', text: 'It still rings, softly.' },
      shell: { name: 'Sea shell', text: 'So far from the coast! The sea was here once.' },
      fossil: { name: 'Stone snail', text: 'A snail that turned to stone, millions of years ago.' },
      flint: { name: 'Flint blade', text: 'A cutting stone from the first people of this land.' },
      skystone: { name: 'Sky stone', text: 'Heavy and dark. It fell from space!' },
      egg: { name: 'Ostrich eggshell', text: 'Travellers carried water in shells like this.' },
      lamp: { name: 'Clay lamp', text: 'A little oil, a little fire, and the night was not so dark.' },
      coin: { name: 'Silver coin', text: 'A trader is still looking for it, perhaps.' },
      ring: { name: 'Copper ring', text: 'Green with age, and just the size of a child\'s finger.' },
      compass: { name: 'Brass star dial', text: 'With this, a guide could find the way by the stars.' }
    },
    animals: {
      fox: { name: 'Sand fox', text: 'Her big ears keep her cool, and hear a beetle under the sand.' },
      oryx: { name: 'White oryx', text: 'Two long horns, seen from far away. It can live for weeks without a drink.' },
      hedgehog: { name: 'Desert hedgehog', text: 'Asleep all day, busy all evening. It rolls up when you come too close.' }
    },
    /* star pictures: points on a 100 x 60 sky, joined in this order */
    stars: [
      { id: 'ladle', name: 'The Big Ladle', text: 'The two stars at the edge of its cup point to the North Star.', pts: [[14, 16], [29, 14], [41, 21], [53, 27], [57, 41], [77, 43], [81, 28]] },
      { id: 'crown', name: 'The Queen\'s Crown', text: 'Five stars in a zigzag. She turns around the North Star all night.', pts: [[20, 18], [34, 38], [49, 24], [65, 42], [80, 20]] },
      { id: 'hunter', name: 'The Hunter', text: 'Look for three stars in a row. They are the belt of the Hunter.', pts: [[36, 9], [42, 30], [34, 50], [64, 52], [55, 27], [62, 11]] },
      { id: 'scorpion', name: 'The Scorpion', text: 'Its red star is the heart, and its tail curls over the sand.', pts: [[24, 10], [33, 17], [41, 26], [47, 37], [57, 47], [71, 49], [80, 40], [74, 31]] },
      { id: 'kite', name: 'The Kite', text: 'At its tail shines one of the brightest stars of the spring sky.', pts: [[50, 53], [38, 34], [40, 18], [54, 8], [65, 20], [61, 36]] },
      { id: 'lion', name: 'The Lion', text: 'His mane is a curl of stars. At the bottom of the curl is his heart.', pts: [[25, 12], [18, 20], [23, 30], [34, 33], [35, 46], [66, 44], [83, 38], [68, 28]] }
    ],
    maps: {
      dunes: [
        '^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^.....^^^......^^^...^^^',
        '^^........^........^....^^',
        '^...WW..............."...^',
        '^...WW......^^...........^',
        '^..........^^^^.....v....^',
        '^^..........^^...........^',
        '^^^...................^^^^',
        '^^.....".............^^^^^',
        '^..................^..^^^^',
        '^...^^......c............^',
        '^..^^^^.............."...^',
        '^...^^..............G....^',
        '^........v...............^',
        '^^..............^^.......^',
        '^^^............^^^^.....^^',
        '^^^^^...........^^....^^^^',
        '^^^^^^^^^^^^^E^^^^^^^^^^^^'
      ],
      plain: [
        '^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^...r...........r.....^^^',
        '^.................."....^^',
        '^..v.................WW..^',
        '^........r...........WW..^',
        '^........................^',
        '^................r.......^',
        '^..".....................^',
        '^.....G.........c........^',
        '^........................^',
        '^...........v............^',
        '^..r................r....^',
        '^........................^',
        '^......r.................^',
        '^.................."..v..^',
        '^^...............r......^^',
        '^^^....................^^^',
        '^^^^^^^^^^^^^E^^^^^^^^^^^^'
      ],
      ruins: [
        '^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^........P..."....r...^^',
        '^^.....bbbbb..bbbbb......^',
        '^......b..........b..v...^',
        '^.."...b..........b......^',
        '^......b....WW....b......^',
        '^......b....WW...........^',
        '^......b.................^',
        '^......bbbb...bbbbb......^',
        '^...r...............P....^',
        '^..................."....^',
        '^....G......c............^',
        '^.................bb.....^',
        '^...bb.............b.....^',
        '^....b...................^',
        '^^......".............v.^^',
        '^^^^.................^^^^^',
        '^^^^^^^^^^^^^E^^^^^^^^^^^^'
      ]
    }
  };
  OD.DESERT.order.forEach(function (id) { OD.PLACES[id] = { name: OD.DESERT.lands[id].name }; });
  var T = {
    hintTrail: 'Desert trips', hintDigWell: 'Dig out the well', hintOldWell: 'Drink and fill', hintCamp: 'Camp', hintDigSand: 'Dig in the sand',
    signTrail: 'The trail post',
    desertOpen: 'Uncle Saeed: "The desert trails are open! Ride to the trail post on the Oasis Path, near the north road."',
    desertRain: 'It rained! For the next days, truffles push up in the desert sand.'
  };
  Object.keys(T).forEach(function (k) { OD.TEXT[k] = T[k]; });
  OD.STAT_LIST = OD.STAT_LIST.concat(['desertTrips', 'truffles', 'desertCamps']);
})(window.OD);
