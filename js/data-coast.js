/* Oasis Days — v4.0 "The Coast": all numbers and texts of the coast and the pearl dive.
 * Logic: coast.js (the beach, the captain, the pearl merchant), coast-dive.js (the dive). Art: art-coast.js.
 * The pearl divers of the Gulf went down on a weighted stone with a nose clip, a rope and a basket; the crew on
 * the dhow pulled them up. One metre here = OD.COAST.metre game pixels. */
(function (OD) {
  'use strict';
  OD.COAST = {
    hours: [6.5, 16],              // the dhow sails between these hours
    energy: 15, minutes: 120,      // one trip
    dives: 3,                      // dives in one trip; one trip a day
    metre: 14,
    breath: [26, 34, 42],          // seconds of breath (by nose clip level)
    basket: [6, 8, 10],            // oysters in one dive (by basket level)
    sink: [95, 125, 160],          // speed on the stone (by stone level)
    swim: 74, haul: 130,           // swimming speed; the crew pulls you up
    littleBreath: 1.6,             // Little Farmers mode: much more breath
    pry: 0.7,                      // seconds to loosen an oyster
    jelly: 3.5, friendBreath: 5,   // breath lost / won
    danaAfter: 140,                // no Dana in this many oysters: the next good oyster has one
    friendAfter: 4,                // a dugong comes at the latest after this many dives without one
    gear: {
      clip: [{ name: 'Wooden nose clip' }, { name: 'Horn nose clip', price: 180, desc: 'Hold your breath 34 seconds.' }, { name: 'Fine horn nose clip', price: 450, desc: 'Hold your breath 42 seconds.' }],
      basket: [{ name: 'Small rope basket' }, { name: 'Rope basket', price: 120, desc: 'Carries 8 oysters on each dive.' }, { name: 'Big rope basket', price: 350, desc: 'Carries 10 oysters on each dive.' }],
      stone: [{ name: 'Light diving stone' }, { name: 'Diving stone', price: 90, desc: 'Sinks faster, so more breath is left.' }, { name: 'Heavy diving stone', price: 260, desc: 'Sinks like an anchor.' }]
    },
    /* the pearls, from common to rare. glow = the light that shows before the shell is open */
    pearls: [
      { id: 'seed', name: 'Seed pearl', price: 4, c: ['#b9ad98', '#efe6d4', '#ffffff'], glow: '#d8e8ee', size: 1.6 },
      { id: 'white', name: 'White pearl', price: 10, c: ['#a9b4c0', '#eef2f6', '#ffffff'], glow: '#e8f6ff', size: 2.4 },
      { id: 'gold', name: 'Golden pearl', price: 22, c: ['#b07a24', '#f2c860', '#fff3c4'], glow: '#ffe08a', size: 2.6 },
      { id: 'rose', name: 'Rose pearl', price: 35, c: ['#b8607c', '#f6b2c4', '#ffeaf0'], glow: '#ffb6cc', size: 2.8 },
      { id: 'moon', name: 'Moonlight pearl', price: 55, c: ['#4a5a94', '#a6b8ee', '#eef2ff'], glow: '#a8bcff', size: 3 },
      { id: 'dana', name: 'The Dana', price: 250, c: ['#b99a7e', '#fdf3e2', '#ffffff'], glow: '#fff6d0', size: 4.2 }
    ],
    /* chances in % by how deep the oyster lay (the rest is an empty shell) */
    odds: [[26, 15, 4, 1.4, 0.3, 0.1], [22, 20, 9, 4.5, 1.6, 0.35], [17, 24, 14, 8, 4.5, 1.1]],
    friends: [
      { id: 'turtle', name: 'Green turtle', text: 'She comes back to the same beach all her life.' },
      { id: 'ray', name: 'Eagle ray', text: 'It flies through the water like a falcon.' },
      { id: 'seahorse', name: 'Seahorse', text: 'It holds on to the seagrass with its tail.' },
      { id: 'dugong', name: 'Dugong', text: 'The gentle sea cow of the Gulf. It eats only seagrass.' }
    ]
  };

  OD.PLACES.coast = { name: 'The Coast' };
  OD.PEOPLE.bukhalid = { name: 'Bu Khalid', role: 'captain of the pearl dhow', chat: [
    'A good diver comes up with breath to spare. Greed is heavier than any stone.',
    'My wife dries the fish, I bring the pearls, and Khalid dreams of falcons!',
    'The deep beds have the old oysters. Old oysters keep the best secrets.',
    'In my grandfather\'s day the whole crew sang when the rope came up.'] };
  OD.PEOPLE.busaif = { name: 'Bu Saif', role: 'pearl merchant', chat: [
    'Hold it to the light. A pearl never lies.', 'I weigh them, I sort them, and I pay fairly.', 'Thirty years I look for the Dana. I have held three.'] };

  OD.COAST.INTRO = [
    ['bukhalid', 'Welcome to the sea! I am Bu Khalid. My wife sells our dried fish at your souq.'],
    ['bukhalid', 'See my dhow? Your great-grandfather\'s friends dived for pearls from boats like her: a stone, a rope, one breath.'],
    ['bukhalid', 'Walk out on the jetty and come aboard. The crew holds your rope. Tug it, and up you come!'],
    ['busaif', 'And whatever shines, bring it to me. I sit under the red awning.']
  ];
  OD.COAST.NEWS = [['saeed', 'The old coast road is open! Go south from the Oasis Path and you reach the sea.'], ['saeed', 'Captain Bu Khalid takes brave divers out for pearls on his dhow.']];

  var T = {
    signCoast: 'South: The Coast', signCoastNorth: 'North: The Oasis Path', coastRoad: 'Fallen rocks block the coast road. Finish The Little Farm to open it.',
    hintDhow: 'Board the dhow', hintPearls: 'Sell pearls', hintCaptain: 'Talk', hintHut: 'Look', trackCoast: 'Song of the Dhow'
  };
  Object.keys(T).forEach(function (k) { OD.TEXT[k] = T[k]; });

  /* Land 5: a side road, next to the Falaj */
  OD.LANDS = OD.LANDS.map(function (l) {
    if (l.id !== 'coast') return l;
    return { id: 'coast', name: 'The Coast', mood: 'Salt wind, a wooden dhow and pearls in the deep.', color: '#8fc7d9', after: 'little', places: ['coast'],      // after = the land that opens it
      missions: [
        { id: 'coastTrip', text: 'Go out on the dhow for your first pearl dive', stat: 'pearlTrips', goal: 1, abs: true },
        { id: 'coastOysters', text: 'Bring up 25 oysters', stat: 'oysters', goal: 25, abs: true },
        { id: 'coastDeep', text: 'Dive 20 metres deep', check: 'coastDeep', goal: 20 },
        { id: 'coastKinds', text: 'Find 3 different kinds of pearl', check: 'coastKinds', goal: 3 },
        { id: 'coastSell', text: 'Sell pearls for 150 coins', stat: 'pearlCoins', goal: 150, abs: true }
      ],
      stars: [
        { id: 'coastFriends', text: 'Meet all 4 sea friends', check: 'coastFriends', goal: 4 },
        { id: 'coastAll', text: 'Find every kind of pearl', check: 'coastKinds', goal: 6 },
        { id: 'coastDana', text: 'Find the Dana', check: 'coastDana', goal: 1 }
      ],
      reward: { coins: 200, text: '200 coins and a place in the dhow\'s crew.' },
      scene: [
        ['bukhalid', 'You dive like one of us now. The crew has a word for that: family.'],
        ['busaif', 'Your pearls will travel further than any of us ever did.'],
        ['bukhalid', 'The rope is yours whenever the sea is calm.']
      ] };
  });
  OD.STAT_LIST = OD.STAT_LIST.concat(['pearlTrips', 'oysters', 'pearlsFound', 'pearlCoins']);
})(window.OD);
