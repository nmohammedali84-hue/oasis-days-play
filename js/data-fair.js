/* Oasis Days — v4.8 "The Season Fair": all numbers and texts. Rules: fair.js. Pictures: art-fair.js. Window: ui-fair.js.
 * The fair board stands in the Souq Village (tile 7,6); it is a spot, not a map letter (solid while you play). */
(function (OD) {
  'use strict';
  OD.FAIR = {
    day: 13,                                 // the fair is on this day of every 14-day season (the festivals are on day 10)
    announce: 11,                            // from this day of the season the tracker and Uncle Saeed speak of it (after the day-10 festival)
    spot: { area: 'village', x: 7, y: 6 },
    /* the show crop of each season: every one you pick is measured, the best of the season is remembered */
    show: {
      winter: { crop: 'carrot', word: 'carrot', title: 'The longest carrot', best: 'longest carrot', unit: 'cm', base: 20 },
      spring: { crop: 'watermelon', word: 'watermelon', title: 'The heaviest watermelon', best: 'heaviest watermelon', unit: 'kg', base: 8 },
      summer: { crop: 'dates', word: 'date bunch', title: 'The biggest date bunch', best: 'biggest date bunch', unit: 'kg', base: 10 },
      autumn: { crop: 'pumpkin', word: 'pumpkin', title: 'The heaviest pumpkin', best: 'heaviest pumpkin', unit: 'kg', base: 12 }
    },
    /* a picked crop measures base x (lo + span x a number from 0 to 1) x (1 + soil x (soil level - 1)); soil level 0 to 3.
     * Soil helps, but it does not decide: the best in level-2 soil is just under the neighbours' best, in level-3 soil just over it. */
    roll: { lo: 0.85, span: 0.30, soil: 0.05 },
    /* the neighbours' entries: base x (lo + span x a number from 0 to 1); Little Farmers: x easy */
    rivals: { lo: 0.95, span: 0.27, easy: 0.9, who: ['juma', 'moza', 'khalfan'] },
    /* the camel beauty show, 0 to 100 points */
    camel: { title: 'The camel beauty show', happy: 0.5, hearts: 20, saddle: { gold: 10, other: 5 }, fed: 10, petted: 10,
      rivals: { lo: 55, span: 30, easy: 0.9, who: ['rashid', 'obaid', 'khalid'], names: ['Shaheen', 'Dhabia', 'Najma'] } },
    ribbons: [
      { id: 'gold', name: 'Gold ribbon', place: 'First place', coins: 150, xp: 40, a: '#e0a820', b: '#fff0a8' },
      { id: 'silver', name: 'Silver ribbon', place: 'Second place', coins: 80, xp: 25, a: '#a8b0b8', b: '#f0f4f8' },
      { id: 'bronze', name: 'Bronze ribbon', place: 'Third place', coins: 40, xp: 15, a: '#b8703a', b: '#f0c8a0' },
      { id: 'green', name: 'Green ribbon', place: 'Took part', coins: 15, xp: 5, a: '#5f9a3e', b: '#d6eab0' }
    ],
    goldSeeds: 3                             // a gold ribbon for the crop also gives this many of its seeds (not for the date palm)
  };

  var TXT = {
    hintFair: 'Fair board',
    fairNews: 'Uncle Saeed showed your entries at the fair: {list}. +{p} coins.',
    fairSaeed: 'I showed your things at the fair yesterday. You won: {list}. Well done! The ribbons hang on the fair board.',
    fairWon: 'The fair: {list}. +{p} coins.'
  };
  Object.keys(TXT).forEach(function (k) { OD.TEXT[k] = TXT[k]; });
})(window.OD);
