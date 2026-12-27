/* Oasis Days — v5.0 "The Village Grows": all numbers and texts. Rules: grow.js. Pictures: art-grow.js. Window: ui-grow.js.
 * Three building sites stand in the Souq Village: the new well (one tile), the school and the clinic (3 x 2 tiles each).
 * They are spots, not map letters (solid while you play). */
(function (OD) {
  'use strict';
  OD.GROW = {
    area: 'village',
    tellDay: 3,                              // from this day the morning news tells you about the first site, once
    neigh: 0.1, neighEasy: 0.2,              // once you have given to a stage, the neighbours bring this part of each missing thing every morning (never coins)
    drink: 25,                               // the new well: a cool drink once a day gives this much energy
    xpBonus: 0.1,                            // the school: this much more XP from everything
    energyBonus: 10,                         // the clinic: your highest energy is this much more
    order: ['well', 'school', 'clinic'],     // one project at a time, in this order
    /* one and many of the crops the builders eat */
    words: { dates: ['date', 'dates'], tomato: ['tomato', 'tomatoes'], mint: ['bunch of mint', 'bunches of mint'], watermelon: ['watermelon', 'watermelons'] },
    /* tiles a site closes off: a farmer saved there walks out through the site (5,1 lies between Uncle Saeed's house and the school) */
    pockets: { school: [{ x: 5, y: 1 }] },
    /* x, y, w, h: the tiles it stands on. xp, pts: the gift when it is finished (pts = friendship with every neighbour).
     * stages: what each one needs (coins, stone, wood, or a crop: food for the builders). */
    projects: {
      well: { name: 'The new well', short: 'new well', hint: 'hintGrowWell', x: 13, y: 6, w: 1, h: 1, xp: 60, pts: 15,
        perk: 'A cool drink here once a day gives you 25 energy.',
        stages: [
          { name: 'the shaft', built: 'dug the shaft', needs: { stone: 8, coins: 60 } },
          { name: 'the stone ring and the pulley', built: 'set the stone ring and the pulley', needs: { stone: 6, wood: 4, dates: 4 } }
        ] },
      school: { name: 'The school', short: 'school', hint: 'hintGrowSchool', x: 6, y: 1, w: 3, h: 2, xp: 120, pts: 25,
        perk: 'The children teach you what they learn: 10% more XP from everything.',
        stages: [
          { name: 'the stone floor', built: 'laid the stone floor', needs: { stone: 12, coins: 120 } },
          { name: 'the walls', built: 'raised the walls', needs: { stone: 10, wood: 8, tomato: 8 } },
          { name: 'the roof and the door', built: 'put on the roof and the door', needs: { wood: 12, coins: 150, mint: 6 } }
        ] },
      clinic: { name: 'The clinic', short: 'clinic', hint: 'hintGrowClinic', x: 14, y: 1, w: 3, h: 2, xp: 160, pts: 35,
        perk: 'The nurse looks after you: your highest energy is 10 more.',
        stages: [
          { name: 'the stone floor', built: 'laid the stone floor', needs: { stone: 14, coins: 180 } },
          { name: 'the walls', built: 'raised the walls', needs: { stone: 12, wood: 10, watermelon: 3 } },
          { name: 'the roof and the door', built: 'put on the roof and the door', needs: { wood: 14, coins: 220, dates: 6 } }
        ] }
    }
  };

  var TXT = {
    hintGrowSite: 'Building site',
    hintGrowWell: 'New well',
    hintGrowSchool: 'School',
    hintGrowClinic: 'Clinic',
    growTold: 'The neighbours want to dig a new well in the Souq Village. Look for the building site there: they need stones and a few coins.',
    growGave: 'You gave {list}. Thank you!',
    growNothing: 'You have nothing of what is missing with you.',
    growReady: 'Everything is here! The neighbours build {stage} tonight.',
    growStage: 'The neighbours {built} of {name}. Next: {next}.',
    growBuilt: '{name} is finished! Every neighbour thanks you. {perk}',
    growNeigh: 'The neighbours brought {list} for {name}.',
    growDrank: 'Cool, sweet water. +{e} energy.',
    growDrunk: 'You had your drink today. Come again tomorrow.'
  };
  Object.keys(TXT).forEach(function (k) { OD.TEXT[k] = TXT[k]; });
})(window.OD);
