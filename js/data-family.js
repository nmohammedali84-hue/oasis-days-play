/* Oasis Days — v5.2 "Family": all numbers and texts. Logic and pictures: family.js.
 * Grandma Rose writes from far away: she wants to live with you, with her grandchildren Sam and Lily.
 * The family house is built at the post next to your tent (map letter f on the farm, tile 7,2); once it stands,
 * the tent becomes the house, Grandma Rose sits in her rocking chair by the door and tells stories from the
 * places she has seen (each one ends with a small task), and Sam and Lily help on the farm every morning. */
(function (OD) {
  'use strict';
  OD.FAMILY = {
    area: 'farm', post: { x: 7, y: 2 },
    letterDay: 6,                                    // the letter comes on this morning (or the first morning after it, for older farms)
    house: { name: 'Family house', coins: 400, wood: 8, stone: 6 },
    storyEvery: 2,                                   // a new story this many days after the last task was done
    play: { x0: 2, y0: 4, x1: 8, y1: 4 },            // Sam and Lily play here in the day (farm tiles; nothing solid there)
    jobs: {
      water: { name: 'Water crops', n: 6, says: 'waters up to 6 dry crops on the farm every morning' },
      weeds: { name: 'Pull weeds', n: 6, says: 'pulls up to 6 weeds on the farm every morning' },
      play: { name: 'Play', n: 0, says: 'plays by the house (no farm job)' }
    },
    kids: { sam: 'Sam', lily: 'Lily' },
    /* the stories: invented, from faraway lands. Each ends with a task; the reward is seeds and a drawing.
     *   task: plant n seeds | harvest n crops | earn n coins (any way) | bring n crops (any kind, from your bag or the camel's saddlebags when she is with you) */
    stories: [
      { id: 'lighthouse', title: 'The Lighthouse on Gull Rock', pic: 'lighthouse', by: 'sam',
        lines: ['Far away, on a cold grey sea, a tall white lighthouse stands on Gull Rock.',
          'Its keeper, Nell, feeds the gulls every morning. On foggy nights the gulls fly round the lamp, calling, and the sailors follow them home.',
          'Nell grows herbs in a little garden behind the lighthouse, out of the wind.'],
        ask: 'Plant 4 seeds, like Nell\'s little garden.', task: { type: 'plant', n: 4 } },
      { id: 'bakery', title: 'The Snow Village Bakery', pic: 'snow', by: 'lily',
        lines: ['High in the mountains, snow covers the roofs all winter long.',
          'Every morning old Mister Tolly bakes bread. The smell drifts down the street, and the whole village wakes up smiling.',
          'He says good bread starts with a good harvest.'],
        ask: 'Harvest 5 crops for Mister Tolly\'s bread.', task: { type: 'harvest', n: 5 } },
      { id: 'balloon', title: 'Up Over the Green Hills', pic: 'balloon', by: 'sam',
        lines: ['Once I flew in a big red balloon over green, green hills.',
          'We floated so high that the sheep looked like tiny clouds, and the rivers shone like silver ribbons.',
          'We took a basket of food to share with the farmers below.'],
        ask: 'Pick 3 crops of any kind and bring them to me for a picnic basket.', task: { type: 'bring', n: 3 } },
      { id: 'forest', title: 'The Forest of Giant Trees', pic: 'forest', by: 'lily',
        lines: ['In one forest the trees are so big that ten people holding hands cannot reach around one.',
          'Every giant tree was once a tiny seed, smaller than your fingernail.',
          'The children there plant a new seed for every tree that falls.'],
        ask: 'Plant 6 seeds, so they can grow big one day.', task: { type: 'plant', n: 6 } },
      { id: 'windmill', title: 'The Singing Windmill', pic: 'windmill', by: 'sam',
        lines: ['On a flat land of tulips stood a windmill that sang when the wind blew.',
          'The miller ground the grain into flour and sold it at the Saturday market.',
          'With the coins he bought ribbons for every child in the town.'],
        ask: 'Earn 150 coins, like the busy miller.', task: { type: 'earn', n: 150 } },
      { id: 'whale', title: 'The Whale and the Ferry', pic: 'whale', by: 'lily',
        lines: ['A little ferry crossed a cold blue bay every day.',
          'One morning a gentle whale swam beside it, all the way across, and blew a fountain of water to say hello.',
          'After that, the ferry children always saved a song for the whale.'],
        ask: 'Pick 5 crops of any kind and bring them to me for the ferry children\'s lunch.', task: { type: 'bring', n: 5 } },
      { id: 'lanterns', title: 'Lanterns on the Ice Lake', pic: 'lanterns', by: 'sam',
        lines: ['In the coldest land, the lake freezes hard and white.',
          'On the longest night, families walk onto the ice with paper lanterns, and the whole lake glows like a sky full of stars.',
          'Then they share the food they grew all year.'],
        ask: 'Harvest 10 crops for the lantern feast.', task: { type: 'harvest', n: 10 } },
      { id: 'clock', title: 'The Clockmaker\'s Garden', pic: 'clock', by: 'lily',
        lines: ['In a quiet town lived a clockmaker with a garden full of flowers.',
          'He planted them so that a different flower opened every hour, and people told the time by looking at his garden.',
          'He saved his coins for years to build a clock tower for the town.'],
        ask: 'Earn 300 coins, for the clock tower.', task: { type: 'earn', n: 300 } }
    ]
  };

  var TXT = {
    hintFamily: 'Family house', hintRose: 'Grandma Rose',
    famLetter: 'A letter from far away! Grandma Rose writes: "Dear, I would love to live with you, with Sam and Lily. Could you build a family house next to your tent?" Its post waits by the tent.',
    famBuilt: 'The family house is built! Grandma Rose, Sam and Lily have moved in.',
    famNoMoney: 'Not enough yet: {need}.',
    famNewStory: 'Grandma Rose has a new story for you. Visit her rocking chair by the house.',
    famHelped: '{who} {did} this morning.',
    famThanks: 'Grandma Rose: "Thank you, dear!" You got {seeds} and a drawing by {by}.',
    famSign: 'A post and a pile of bricks next to your tent. Here a family house can be built, for Grandma Rose and her grandchildren.'
  };
  Object.keys(TXT).forEach(function (k) { OD.TEXT[k] = TXT[k]; });
  OD.STAT_LIST = OD.STAT_LIST.concat(['familyBuilt', 'familyTasks']);      // saved with the farm
})(window.OD);
