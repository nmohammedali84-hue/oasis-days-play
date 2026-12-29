/* Oasis Days — v5.1 "Camel Lessons" data: your camel teaches a new player to farm and to grow the farm, one small
 * goal at a time (his choice 2026-12-29: the camel is the teacher, no new person). Logic and card: js/lessons.js.
 * {camel} is the camel's name. goal: the card's line. done: what she says when it is done (+ the gift, if any).
 * show: the Watch & Learn lesson that "Show me" plays (data-bot.js), 0 = no Show me. gift: seeds only, never coins. */
(function (OD) {
  'use strict';
  OD.LESSONS = {
    hello: 'Hi! I am {camel}. I will show you how to farm, one small step at a time.',
    bye: 'You know how to farm now! Plant, water, sell and grow. Press the green leaf (H) any time you need a hint.',
    sleepHint: 'All watered! Sleep in your tent: crops grow at night.',
    offNote: 'Camel lessons are off. Settings can turn them on again.',
    steps: [
      { id: 'plant', goal: 'Plant 3 seeds in the dug soil.', done: 'Well done! Seeds need water to grow.', show: 1 },
      { id: 'water', goal: 'Water your new crops with the can.', done: 'Good! Water them every day and they will grow.', show: 1 },
      { id: 'feed', goal: 'Walk up to me and feed me, please!', done: 'Yum, thank you! A fed camel is a happy camel.', show: 3 },
      { id: 'sleep', goal: 'Sleep in your tent. Crops grow while you sleep.', done: 'Good morning! Look, your crops grew a little.', show: 0 },
      { id: 'harvest', goal: 'Water your crops each day. When one is ripe, harvest it.', done: 'Your first harvest! Take some tomato seeds too.', show: 2, gift: { tomato: 2 } },
      { id: 'sell', goal: 'Sell crops at Uncle Saeed\'s stall in the Souq Village.', done: 'Your first coins! Coins buy seeds and tools.', show: 4 },
      { id: 'seeds', goal: 'Buy new seeds at the same stall.', done: 'Nice! Try a crop you have not grown yet.', show: 0 },
      { id: 'order', goal: 'Take an order in the stall\'s Orders tab, then bring the crops.', done: 'Orders pay more than selling! Here are some cucumber seeds.', show: 5, gift: { cucumber: 3 } },
      { id: 'dig', goal: 'Make your field bigger: dig a new plot with the hoe.', done: 'More soil, more crops!', show: 0 },
      { id: 'upgrade', goal: 'Save coins and buy a better tool at Obaid\'s forge in the village.', done: 'A better tool makes farm work easier!', show: 0 }
    ]
  };
})(window.OD);
