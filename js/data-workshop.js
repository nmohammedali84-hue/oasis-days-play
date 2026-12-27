/* Oasis Days — v4.7 "The Workshop": all numbers and texts. Rules: workshop.js. Pictures: art-workshop.js. Window: ui-workshop.js.
 * The workshop is built at its post beside the farm stand, near the east gate (map letter y, tile 27,5); you stand on 27,6 to use it. */
(function (OD) {
  'use strict';
  OD.WORKSHOP = {
    area: 'farm', post: { x: 27, y: 5 }, door: { x: 27, y: 6 },
    build: { coins: 250, wood: 10 },
    shelves: 3,                              // three batches at a time; one batch = one good
    standFactor: 1.15,                       // on your farm stand a good pays its souq price x this (a Regular: + the stand's regular bonus)
    order: ['pickles', 'tomatoPaste', 'mintTin', 'loomi', 'datePaste'],
    /* needs: crops for one batch. days: mornings until it is ready. price: at the souq. learn: goods made before you know it. */
    goods: {
      pickles: { name: 'Pickled cucumbers', one: 'jar of pickled cucumbers', plural: 'jars of pickled cucumbers', needs: { cucumber: 3 }, days: 1, price: 65, learn: 0, color: '#8fb84a',
        how: 'Cucumbers in salt water with a little garlic.' },
      tomatoPaste: { name: 'Tomato paste', one: 'jar of tomato paste', plural: 'jars of tomato paste', needs: { tomato: 4 }, days: 1, price: 110, learn: 0, color: '#c8402c',
        how: 'Tomatoes cooked down slowly, thick and red.' },
      mintTin: { name: 'Dried mint tea', one: 'tin of dried mint tea', plural: 'tins of dried mint tea', needs: { mint: 4 }, days: 1, price: 85, learn: 3, color: '#4f9a58',
        how: 'Mint leaves dried in the shade, for tea all year.' },
      loomi: { name: 'Dried limes (loomi)', one: 'bag of dried limes', plural: 'bags of dried limes', needs: { lime: 4 }, days: 2, price: 55, learn: 8, color: '#8a6a3a',
        how: 'Limes left in the sun until they are dark and light. This takes two days.' },
      datePaste: { name: 'Date paste', one: 'jar of date paste', plural: 'jars of date paste', needs: { dates: 2 }, days: 1, price: 180, learn: 15, color: '#7a4a22',
        how: 'Soft dates pressed into a sweet paste.' }
    },
    /* which neighbours look for which goods on your farm stand */
    likes: {
      juma: ['pickles', 'datePaste'], moza: ['pickles', 'mintTin'], ummkhalid: ['tomatoPaste', 'loomi'], khalid: ['datePaste'],
      hessa: ['mintTin', 'datePaste'], obaid: ['tomatoPaste', 'pickles'], khalfan: ['loomi', 'datePaste']
    }
  };

  var TXT = {
    hintWorkshop: 'Workshop',
    workshopSign: 'A post and a pile of mud bricks near the east gate. Here you can build a workshop: it turns your crops into goods that are worth more.',
    workshopBuilt: 'Your workshop is built! Make a batch: it is ready the next morning.',
    workshopNoMoney: 'Not enough yet: {need}.',
    workshopStarted: '{good} is on the shelf. Ready {when}.',
    workshopGot: 'From the workshop: {list}.',
    workshopGotLearned: 'From the workshop: {list}. New recipe: {good}!',
    workshopReady: '{n} {things} ready in your workshop.',
    workshopNoShelf: 'All three shelves are in use.',
    workshopNeed: 'You need {need}.',
    workshopSold: 'Sold {n} {good}: +{p} coins.'
  };
  Object.keys(TXT).forEach(function (k) { OD.TEXT[k] = TXT[k]; });
})(window.OD);
