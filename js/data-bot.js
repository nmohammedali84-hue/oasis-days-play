/* Oasis Days — v1.9.3 "Watch & Learn": everything the demo shows and says, its six lessons and the
 * numbers behind its choices. The demo plays the game by itself with your rules while you watch.
 * Change its plan, reasons, lessons and tips here (see HOW_TO_EDIT.txt).
 * Its brain is js/bot.js, its panel, the cards and the buttons js/ui-bot.js. */
(function (OD) {
  'use strict';
  OD.BOT = {
    name: 'Watch & Learn',
    slot: 'demo',                      // the demo farm's name inside the game
    slotKey: '.demo',                  // the demo farm is saved under its own key, never in your slots
    introKey: 'oasisDays.demo.intro',  // remembers that the intro card was shown once
    styleKey: 'oasisDays.demo.style',  // remembers the demo style
    speeds: [1, 2, 4],
    cardSeconds: 6,                    // the "Today's lesson" card closes by itself after this many seconds
    noteSeconds: 8,                    // a lesson note ("nothing is ripe yet…") stays this long on the panel
    /* the three demo styles (Settings > "Demo style") */
    styles: {
      careful: { name: 'Careful', note: 'Keeps savings, grows regrowing crops while money is low.', reserve: 30, spendShare: 0.6, maxPlots: 24, regrowBoostUntil: 150, energyReserve: 22 },
      fast: { name: 'Fast money', note: 'Spends on the crops that earn the most coins per day.', reserve: 10, spendShare: 1, maxPlots: 32, regrowBoostUntil: 0, energyReserve: 14 },
      restore: { name: 'Restoration first', note: 'Brings coins and crops to the current Oasis Restoration goal first.', reserve: 10, spendShare: 0.5, maxPlots: 20, regrowBoostUntil: 150, energyReserve: 22, giveAbove: 20 }
    },
    alfalfa: [4, 6],                   // the demo always keeps 4-6 alfalfa plants (or feed) for the camel
    keepFeed: 4,                       // alfalfa it never sells
    restEnergy: 30,                    // under this it rests under the ghaf (once a day)
    eatEnergy: 18,                     // under this it eats a snack from the item bar
    souqFrom: 7, souqUntil: 16.5,      // hours it goes to the souq
    sleepAt: 21,                       // it goes to bed by 21:00 at the latest (always before midnight)
    sleepEarlyFrom: 14                 // with nothing left to do it sleeps from 14:00
  };

  /* the six lessons the demo walks through (the progress row on its panel). jobs: the steps that
   * show a lesson; tap a number on the panel to jump to that lesson. */
  OD.BOT_LESSONS = [
    { n: 1, name: 'Plant & water', intro: 'Plant seeds that grow this season, then water every crop each day.', jobs: ['water', 'water2', 'plant', 'dig', 'clear'] },
    { n: 2, name: 'Harvest', intro: 'Ripe crops are harvested; tomatoes and mint grow again.', jobs: ['harvest'] },
    { n: 3, name: 'Care for the camel', intro: 'Feed, fill the trough and pet the camel every day.', jobs: ['feed', 'trough', 'pet'] },
    { n: 4, name: 'Sell at the souq', intro: 'Pack the harvest, sell it at the souq stall and buy new seeds.', jobs: ['storeTake', 'souq', 'sell', 'buy', 'buyFeed'] },
    { n: 5, name: 'Orders pay more', intro: 'Neighbours post orders at the stall: they pay more than selling.', jobs: ['orders', 'deliver', 'takeOrder'] },
    { n: 6, name: 'Bring the water back', intro: 'Coins and crops brought to Uncle Saeed restore the falaj, step by step.', jobs: ['look', 'give'] }
  ];
  /* what a lesson says when it cannot be shown right now (then the demo goes on with its day) */
  OD.BOT_LESSON_NOTES = {
    1: 'Every crop is watered and there is no free plot or seed to plant now. The demo plants again after the souq.',
    2: 'Nothing is ripe yet: a crop ripens after enough watered days. The demo harvests as soon as one is ready.',
    3: '{camel} is fed, watered and petted for today. The demo cares for her again tomorrow morning.',
    4: 'The demo goes to the souq between 07:00 and 16:30. It goes there in the morning.',
    5: 'The demo reads the orders at the souq stall between 07:00 and 16:30. It goes there in the morning.',
    6: 'Uncle Saeed is visited in the daytime. The demo goes to him tomorrow.',
    tired: 'Too tired for that now: rest or sleep first.',
    all: 'All 6 lessons seen. Take over whenever you are ready!'
  };

  /* what the panel shows for each step: [the action, in bold] + [one line: why] */
  OD.BOT_SAYS = {
    water: ['Water the {crop}', 'Water first: crops only grow on watered days.'],
    water2: ['Water the {crop} again', 'Hot day: crops need a second drink after 12:00.'],
    refill: ['Fill the watering can', 'The can is empty, and falaj water is free.'],
    feed: ['Feed {camel}', 'A fed camel stays happy, strong and fast.'],
    trough: ['Fill {camel}\'s trough', '{camel} drinks 4 water from the trough every night.'],
    pet: ['Pet {camel}', 'Petting once a day gives hearts.'],
    weed: ['Pull a weed', 'Weeds halve a crop\'s growth.'],
    clearSand: ['Clear sand off a plot', 'A plot under sand cannot grow.'],
    harvest: ['Harvest the {crop}', 'Ripe crops are money, and regrowing ones grow again.'],
    plant: ['Plant {crop}', '{why}'],
    dig: ['Dig a new plot', 'More seeds than free plots: dig only what you can water.'],
    clear: ['Clear land', 'Weeds and rocks make room for new plots.'],
    storeTake: ['Pack the harvest', 'Only what you carry can be sold.'],
    souq: ['Walk to the souq', 'Sell the harvest and buy seeds at the stall.'],
    orders: ['Read the orders', 'Orders pay more than the stall: take one when you have the crop.'],
    deliver: ['Deliver {who}\'s order', 'Orders pay more than the stall, so they come first.'],
    takeOrder: ['Take {who}\'s order', 'You already carry the {crop} for it.'],
    sell: ['Sell {n} {crop}', 'Sell what is not needed for orders, the goal or the camel.'],
    buy: ['Buy seeds: {n} {crop}', '{why}'],
    buyFeed: ['Buy alfalfa feed', '{camel} needs food tomorrow.'],
    look: ['Visit Uncle Saeed', 'He shows what the falaj needs: coins and crops bring the water back.'],
    give: ['Bring {what} to Uncle Saeed', 'Every gift for the falaj brings the water back a step.'],
    rest: ['Rest under the ghaf', 'Low energy: the shade gives +20 once a day.'],
    eat: ['Eat {food}', 'Low energy: a snack helps.'],
    home: ['Walk home', 'Back to the farm work.'],
    wait: ['Wait for the afternoon', 'Hot day: the second watering is only possible after 12:00.'],
    sleep: ['Go to sleep', 'Sleep starts a new day and saves the farm: always before midnight.'],
    think: ['Thinking…', '']
  };
  /* the reasons for its seed choices (shown as the "why" of planting and buying) */
  OD.BOT_WHY = {
    regrow: 'In season, and they regrow every {n} days: one packet keeps paying.',
    best: 'In season, and the best coins per day you can afford.',
    feed: '{camel} needs 4-6 alfalfa plants growing.',
    goal: 'The restoration goal needs them.',
    cheap: 'Cheap seeds while money is low.',
    have: 'The seeds are already in the bag.'
  };
  /* the plan for every day, in order (the checklist on the panel) */
  OD.BOT_PLAN = [['water', 'Water every crop'], ['camel', 'Care for the camel'], ['weeds', 'Pull weeds'], ['harvest', 'Harvest ripe crops'],
    ['plant', 'Plant in-season seeds'], ['souq', 'Souq: orders, sell, buy'], ['rest', 'Rest if tired'], ['sleep', 'Sleep before midnight']];

  /* one tip at the end of each day: the first one that fits what happened */
  OD.BOT_TIPS = [
    { when: 'hot', text: 'Hot day tomorrow? Water every crop twice — the second time after 12:00.' },
    { when: 'delivered', text: 'Orders pay more than the stall. Take one when you already have the crop.' },
    { when: 'dug', text: 'Dig only as many plots as you can water every day — dry crops stop growing.' },
    { when: 'boughtRegrow', text: 'Tomatoes and mint regrow: one packet keeps paying, which helps when money is short.' },
    { when: 'rested', text: 'The ghaf on the Oasis Path gives +20 energy once a day — rest before you run out.' },
    { when: 'noSell', text: 'Store the harvest, then take it to the souq in your bag (15 on foot) or on your camel.' },
    { when: 'any', text: 'Water first, every morning: a crop grows only on days it was watered.' },
    { when: 'any', text: 'Keep 4-6 alfalfa growing so your camel never goes hungry.' },
    { when: 'any', text: 'Plant only what grows this season — out of season it just waits.' }
  ];

  var TXT = {
    demoWatch: 'Watch & Learn', demoWatchSub: 'See how to farm, sell and grow – then take over',
    demoNow: 'Now:', demoTake: 'Take over?', demoTakeQ: 'The demo stops here and you play on from this spot.',
    demoYes: 'Yes, I\'ll play', demoKeep: 'Keep watching', demoStyle: 'Demo style', demoSlot: 'Demo farm',
    demoCopy: 'Demo farm (recommended)', demoOwn: 'Play my farm',
    demoOwnQ: 'The demo will play on YOUR farm and its save, with the same rules as you. Are you sure?', demoOwnYes: 'Yes, play my farm',
    demoDay: 'Today\'s lesson', demoLessons: 'Lessons',
    demoIntro: 'This farm plays by itself so you can learn. Press any key or tap to take over.', demoIntroGo: 'Start watching'
  };
  Object.keys(TXT).forEach(function (k) { OD.TEXT[k] = TXT[k]; });
})(window.OD);
