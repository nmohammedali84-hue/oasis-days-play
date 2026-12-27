/* Oasis Days — v4.6 "The Farm Stand": all numbers and texts. Rules: stand.js. Pictures: art-stand.js. Window: ui-stand.js.
 * The stand is built at its post by the east gate of the farm (map letter x, tile 29,5); a customer stands on 29,6. */
(function (OD) {
  'use strict';
  OD.STAND = {
    area: 'farm', post: { x: 29, y: 5 }, customer: { x: 29, y: 6 },
    build: { coins: 200, wood: 8 },
    crates: 6, crateMax: 12,                 // six crates, one crop each, up to twelve in a crate
    open: 9 * 60, close: 17 * 60,            // neighbours come between 9:00 and 17:00
    late: 30,                                // minutes after which a neighbour is at the stand anyway (you were far away)
    stay: 12,                                // minutes a neighbour stays after buying
    buy: [1, 3], buyRegular: [2, 3],         // how many one neighbour buys
    otherChance: 0.6,                        // no favourite on the stand: this often they take something else (Little Farmers: always)
    /* the price at the stand = the souq price x (base + what applies below), rounded */
    price: { base: 1.25, wanted: 0.25, plenty: -0.15, regular: 0.05 },
    regularAt: 5,                            // purchases until a neighbour is a Regular
    regularWeight: 2,                        // a Regular is this many times as likely to come
    giftEvery: 3,                            // a Regular leaves a small gift with every third purchase
    gift: { seeds: 2, wood: 1 },
    stars: [0, 15, 40, 90, 170, 300],        // things sold in all -> stars 0 to 5
    visitors: 4,                             // visitors a day with no stars; one more for every star
    /* who comes (Uncle Saeed and Rashid keep their own stalls) and what each one likes best */
    people: {
      juma: ['watermelon', 'okra', 'potato', 'tomato', 'sweetCorn'],
      moza: ['mint', 'lettuce', 'spinach', 'chard', 'cucumber', 'luffa'],
      ummkhalid: ['tomato', 'onion', 'garlic', 'eggplant', 'bottleGourd', 'bellPepper'],
      khalid: ['strawberry', 'watermelon', 'melon', 'carrot', 'sweetPotato', 'okra'],
      hessa: ['mint', 'strawberry', 'carrot', 'bellPepper', 'squash', 'okra'],
      obaid: ['watermelon', 'potato', 'onion', 'chili', 'okra', 'squash'],
      khalfan: ['okra', 'beans', 'zucchini', 'cabbage', 'pumpkin', 'radish']
    },
    stamps: [{ id: 'palm', name: 'Palm' }, { id: 'sun', name: 'Sun' }, { id: 'camel', name: 'Camel' }, { id: 'wave', name: 'Falaj wave' }],
    colours: [{ id: 'teal', name: 'Teal', a: '#2a8c8a', b: '#bfe6dc' }, { id: 'red', name: 'Red', a: '#b8443a', b: '#f2cdb8' },
      { id: 'gold', name: 'Gold', a: '#c8922e', b: '#f6e2a8' }, { id: 'green', name: 'Green', a: '#5f9a3e', b: '#d6eab0' }]
  };

  var TXT = {
    hintStand: 'Farm stand',
    standSign: 'A post and a few planks by the gate. Here you can build your own farm stand: neighbours walk by and buy your crops.',
    standBuilt: 'Your farm stand is built! Put crops on it: neighbours come between 9:00 and 17:00.',
    standNoMoney: 'Not enough yet: {need}.',
    standSale: '{who} bought {n} {crop} at your stand: +{p} coins.',
    standGift: '{who} left a thank-you gift at your stand: {gift}.',
    standRegular: '{who} is now a Regular at your stand!',
    standStar: 'Your stand has {n} of 5 stars now. One more neighbour comes every day.',
    standNews: 'Your farm stand sold {n} {things} yesterday: +{p} coins.',
    standFull: 'No room for that on the stand.',
    standBagFull: 'Your bag is full.',
    standThanks: 'Thank you!'
  };
  Object.keys(TXT).forEach(function (k) { OD.TEXT[k] = TXT[k]; });
})(window.OD);
