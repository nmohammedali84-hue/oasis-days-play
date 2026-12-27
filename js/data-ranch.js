/* Oasis Days — v1.7 "Fire, Flock & Sound": the numbers and words for the animal area, the
 * barn (hadheera), the animals, their products and the night campfire. Logic: js/ranch.js,
 * windows: js/ui-ranch.js. See HOW_TO_EDIT.txt. */
(function (OD) {
  'use strict';
  OD.RANCH = {
    /* the animals: what they eat and drink each day, and what they give */
    kinds: {
      sheep: { name: 'Sheep', sheet: 'sheep', product: 'wool', every: 3, happyEvery: 2, price: 120, sound: 'bleat', max: 6, where: 'pen' },
      cow: { name: 'Cow', sheet: 'cow', product: 'milk', every: 1, happyEvery: 1, price: 300, sound: 'moo', max: 4, where: 'yard' },
      bull: { name: 'Bull', sheet: 'bull', product: null, every: 0, price: 350, sound: 'snort', max: 2, where: 'yard' }
    },
    names: { sheep: ['Ghaima', 'Qutna', 'Sahaba', 'Nada', 'Thalja', 'Laila'], cow: ['Zubda', 'Asal', 'Hamra', 'Saffra'], bull: ['Sakhr', 'Jabal'] },
    /* v1.9.6 "Locked Pen": the gates of the sheep pen and the barn yard. false = closed and locked:
       nobody walks through, the animals never leave, the flock grazes inside the pen; you feed, water,
       pet and collect from outside (troughs and the basket sit on the fence line). true = open as before. */
    gateOpen: false,
    /* v3.0 "Real Life" part 3: the farmer still cannot open the gate, but every morning it swings open by itself
       for the flock: out to graze, home at sunset, then it closes. They never cross a closed fence and never go
       further than OD.FAUNA.flock.graze. false = they graze inside the pen all day, as in v1.9.6. */
    grazeOut: true,
    startSheep: 2,                 // the farm starts with 2 sheep in the pen
    barnStart: { cow: 2, bull: 1 },// the barn comes with 2 cows and 1 bull
    happyFed: 10,                  // happiness each night they were fed AND watered
    happySad: 15,                  // happiness lost each night they were not (never below 0, they never die)
    happyGood: 80,                 // happy animals (80+) give 2 wool / 2 milk instead of 1
    petPts: 20, perHeart: 100, maxHearts: 5,     // petting once a day: +20; 100 points per heart
    petHappy: 5,
    feedPer: 1,                    // 1 alfalfa feed or 1 hay per animal per day
    waterPer: 1,                   // 1 can of water per animal per day
    /* the barn mission */
    barn: { coins: 250, wood: 8, xp: 60 },
    /* products: sell prices and what you can make */
    products: {
      wool: { name: 'Wool', sell: 25, desc: 'From your sheep. Sell it, or spin it into thread for Sadu weaving.' },
      milk: { name: 'Milk', sell: 15, desc: 'Fresh milk from your cows, every day.' },
      laban: { name: 'Laban', sell: 28, from: { milk: 1 }, desc: 'Cool drinking yoghurt (+12 energy if you drink it).', energy: 12 },
      cheese: { name: 'Cheese', sell: 50, from: { milk: 2 }, desc: 'White cheese made from 2 milk.' },
      hay: { name: 'Hay', price: 4, desc: 'Feeds one animal for a day.' }
    },
    spinThread: 2,                 // 1 wool -> 2 wool thread for the loom
    /* the bull's plough: tills a 3 x 3 square at once */
    plough: { uses: 3, energy: 4, size: 1 },
    /* the campfire */
    fire: { fromHour: 19, burnOut: 23.5, wood: 2, energy: 15, giftChance: 0.35, guestChance: 0.6, startWood: 3,
      frondsPerDay: [2, 3], guests: ['saeed', 'hessa'], extraGuests: ['juma', 'moza', 'rashid', 'khalfan'] },
    fireGifts: [{ kind: 'food', id: 'dateSnack', n: 2, text: 'Hessa gives you two sweet dates from her basket.' },
      { kind: 'item', id: 'honey', n: 1, text: 'Uncle Saeed gives you a small jar of sidr honey.' },
      { kind: 'seeds', id: 'mint', n: 3, text: 'A neighbour presses three mint seeds into your hand.' },
      { kind: 'firewood', n: 2, text: 'Someone brought two dry palm fronds for tomorrow\'s fire.' }],
    fireQuiet: ['The fire crackles. Sparks rise into the dark and the stars come out one by one.',
      'You warm your hands. Far away, a camel grunts in her sleep.',
      'The wood pops and hisses. The smell of smoke and palm fronds fills the night.']
  };
  var TXT = {
    signAnimals: 'Sheep pen and the barn (hadheera)', hintFire: 'Campfire', hintFeedAnimals: 'Animal trough', hintBarn: 'The barn', hintPet: 'Pet',
    frondGot: 'Dry palm frond: +1 firewood ({n})', fireTooEarly: 'Light the fire after 19:00, when the day is done.',
    fireNoWood: 'You need {n} firewood. Pick up dry palm fronds under the palms.', fireLit: 'The fire is burning. Sit by it before you sleep.',
    fireOut: 'The fire has burned down to embers.', animalPetted: '{name} is happy: +♥', animalPettedAlready: 'You already petted {name} today.',
    animalsFed: 'Fed {n} animals.', animalsWatered: 'The animals have fresh water.', notEnoughFeed: 'You need {n} alfalfa feed or hay (storehouse, bag or the souq).',
    collected: '+{n} {item}', barnBuilt: 'The barn is built! 2 cows and a bull move in.', ploughOn: 'Sakhr is ready to plough: use the hoe on the field to till 3 × 3 at once ({n} left today).',
    ploughDone: 'The bull pulls the plough: {n} tiles tilled at once.', boughtAnimal: '{name} the {kind} joins your farm!'
  };
  Object.keys(TXT).forEach(function (k) { OD.TEXT[k] = TXT[k]; });
})(window.OD);
