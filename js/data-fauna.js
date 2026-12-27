/* Oasis Days — v1.8.1 "Life Around the Farm": the numbers for the flock of sheep, Mezyona's own
 * day, the birds, the crows and the scarecrows. Logic: js/fauna.js (flock, crows, scarecrows),
 * js/camel.js (Mezyona's routine) and js/life.js (small birds, birds circling high).
 * Everything here is only life to look at: it never hurts a crop, an animal or the farmer.
 * Hours are 0-24 (9.5 = 09:30). Tiles are 16 pixels. See HOW_TO_EDIT.txt. */
(function (OD) {
  'use strict';
  OD.FAUNA = {
    /* ---- the flock: your own sheep lead, Uncle Saeed's small flock follows ---- */
    flock: {
      wildAdults: [2, 4],          // Uncle Saeed's sheep: 4 with your 2, fewer if you own more (the flock stays 6-8)
      lambs: 2,                    // lambs that follow their mothers (and hop to catch up)
      flockSize: 6,                // adults in the whole flock (your sheep + Saeed's), lambs on top
      outHour: 9,                  // the flock walks out of the pen to graze
      backHour: 17.75,             // sunset: they walk back into the pen together
      nightHour: 20.5,             // they sleep in a cluster in the pen until 05:30 (as before)
      morningHour: 5.5,
      graze: { x0: 19, y0: 2, x1: 28, y1: 5 },   // the grazing ground east of Mezyona's shelter
      gateRoute: [[25, 9], [25, 8], [25, 7], [25, 6]],   // from inside the pen out through the gate
      sleepSpot: [26, 9.4],        // where they sleep in a cluster (tiles)
      speed: 0.55,                 // tiles per second while grazing (slow)
      walkSpeed: 0.9,              // tiles per second going out / coming home
      leaderGraze: [4, 9],         // the leader grazes this many seconds, then walks a little
      spread: 2,                   // how loose the group is (tiles from the leader)
      space: 21,                   // pixels: grazing sheep keep this much room between them
      shyDist: 18,                 // pixels: closer than this and a sheep steps gently away
      shyFor: 1.2, calmFor: 3.5,   // seconds stepping away, then seconds it lets you come close (to pet)
      bleatEvery: [7, 16]          // seconds between bleats (a lamb answers now and then)
    },
    /* ---- Mezyona's own day (when you are not riding her) ---- */
    camel: {
      firstSit: 45,                // seconds she rests after you start or load
      sit: [25, 45],               // seconds sitting and chewing between walks
      sitHungry: [8, 12],          // hungry or thirsty (below 40): she gets up much more often
      hungryBelow: 40,
      eat: 4, drink: 3.5, look: 2.5, // seconds at the feeder, at the water trough, looking around
      speed: 1.2,                  // tiles per second
      feedSpot: [13, 3], drinkSpot: [16, 3],  // where she stands to eat (beside the feeder) and to drink (her place by the trough)
      waitNear: 40,                // pixels: she does not get up while you stand this close
      afterCall: 25,               // seconds she stays with you after a whistle or a ride, then walks home
      shade: { from: 11.5, to: 15.5, spot: [22, 4], weather: ['sunny', 'hot', 'drought'] },   // v3.0: the midday heat: she rests under the palm by the grazing ground
      grunt: 0.5                   // chance of a grunt when she gets up hungry or thirsty
    },
    /* ---- small birds on the ground (sparrows, doves) and birds circling high ---- */
    birds: {
      flocks: { farm: 3, other: 2 }, perFlock: [3, 5],
      scareDist: 34,               // pixels: the whole little flock flies up when you come this close
      backAfter: [10, 22],         // seconds until a flock lands again somewhere else
      nightFlocks: 1,              // fewer birds at night (one flock of doves sleeps)
      circling: 2,                 // birds of prey circling slowly high over the oasis in the daytime
      circleRadius: [55, 85], circleSpeed: [0.12, 0.2],   // pixels, turns per second
      shadow: [16, 34],            // how far below a high bird its shadow falls on the ground (pixels)
      chirpMorning: [2.5, 6],      // seconds between chirps 05:30-10:00
      chirpDay: [10, 22],          // and later in the day
      owlEvery: [25, 50]           // seconds between owl calls at night
    },
    /* ---- crows and the scarecrow ---- */
    crows: {
      count: [2, 4],               // crows over the farm in the daytime
      fromHour: 6.5, toHour: 18.5,
      scareTiles: 5,               // a scarecrow keeps crows out of this many tiles around it
      circle: [5, 10],             // seconds circling over the fields before trying to come down
      stay: [6, 14],               // seconds on a fence post / palm top / rock / field edge
      fieldTry: 0.55,              // chance they try to come down on a field (and meet the scarecrow)
      flySpeed: 52, walkSpeed: 7,  // pixels per second
      shyDist: 40,                 // pixels: a landed crow flies off when you come this close
      cawChance: 0.35              // chance of a caw now and then while sitting
    },
    scarecrow: {
      start: [{ x: 8, y: 13 }],    // the farm starts with one, between the old fields and the south fence
      cost: { wood: 2, cloth: 1 }, // palm wood + old cloth
      clothPrice: 6,               // an old kandura or ghutra cloth at Uncle Saeed's stall
      max: 8                       // scarecrows standing on the farm at most
    }
  };
  var TXT = {
    scarecrow: 'Scarecrow', hintScarecrow: 'Scarecrow', hintPlaceScarecrow: 'Place scarecrow', hintTakeScarecrow: 'Pick up scarecrow',
    scarecrowPlaced: 'The scarecrow stands guard. Crows keep 5 tiles away from it.', scarecrowTaken: 'You pick up the scarecrow (+1 to carry).',
    scarecrowNone: 'You have no scarecrow to place. Use a scarecrow to make one (2 palm wood + 1 old cloth).',
    scarecrowHere: 'Scarecrows stand on your farm.', scarecrowNoRoom: 'There is no room for a scarecrow here.',
    scarecrowMax: 'That is enough scarecrows for one farm.', scarecrowMade: 'You stuff an old work shirt with straw, tie on a burlap head and an old straw hat: +1 scarecrow.',
    saeedSheep: 'One of Uncle Saeed\'s sheep. It grazes with your flock.', clothItem: 'Old cloth'
  };
  Object.keys(TXT).forEach(function (k) { OD.TEXT[k] = TXT[k]; });
  /* the scarecrow you carry has its own slot at the end of the item bar */
  OD.HOTBAR.push({ id: 'scarecrow', kind: 'scarecrow' });
})(window.OD);
