/* Oasis Days — v1.9 "Oasis Pastimes": every number and text of the six optional pastimes.
 * Change unlock days, rewards, riddles and the treasure spots here (see HOW_TO_EDIT.txt).
 * Rules: pastimes.js (unlocks, rewards, the Journal page, the tent shelf) and one file per
 * pastime: pt-falcon.js, pt-race.js, pt-haggle.js, pt-riddles.js, pt-treasure.js, pt-luqaimat.js.
 *
 * Every pastime is OPTIONAL, takes under 2 minutes, can be closed at any time without losing
 * anything, and pays its reward only once a day (playing again the same day is just for fun). */
(function (OD) {
  'use strict';

  /* ---------- the six pastimes, in the order they unlock ----------
   *  unlockDay   the day it opens (treasures open with the first old map piece instead)
   *  who         the villager who announces it on that morning (the lines are below)
   *  where/when  shown in the Journal and the Activities window
   *  hint        shown while it is still locked: a hint, never a spoiler */
  OD.PASTIMES = [
    { id: 'haggle', name: 'Souq haggling', icon: 'pt_haggle', unlockDay: 3, who: 'saeed',
      where: 'At the souq stall, when you sell a full basket (6 of one crop)', when: 'Any time the souq is open',
      reward: 'Up to 20% more for one basket a day; traders remember you',
      hint: 'Uncle Saeed says the traders like a good conversation…',
      lines: ['From today you may haggle at the souq! When you sell a full basket of one crop, choose "Haggle".',
        'Be polite, be firm or make us laugh — every trader likes something different. A good haggle gives up to a fifth more. And never less than the normal price, I promise.'] },
    { id: 'falconry', name: 'Falconry', icon: 'pt_falcon', unlockDay: 4, who: 'saeed',
      where: 'The falcon perch at the desert edge (Oasis Path, top right)', when: '06:00 – 18:30, not in a sandstorm',
      reward: 'Coins, falconry badge levels 1-5; level 5: a falcon perch for your farm',
      hint: 'Something with sharp eyes is waiting for a trainer…',
      lines: ['I have a gift to lend you: my falcon, Sahm. She waits on her perch at the desert edge, on the Oasis Path.',
        'Hold to swing the lure, and let go when she flies into the glowing ring. Every time you train her, she grows a little wiser.'] },
    { id: 'riddles', name: 'Majlis riddles', icon: 'pt_riddle', unlockDay: 5, who: 'khalid',
      where: 'The majlis in the Souq Village (the red rug), with dates and gahwa', when: 'Evenings 18:30 – 21:30, one riddle a night',
      reward: 'Friendship with the elders, 10 coins, sometimes an old map piece',
      hint: 'The evenings in the village will soon be full of clever questions…',
      lines: ['Grandmother Shamsa has come to stay in the oasis! Every evening she sits in the majlis with dates and gahwa.',
        'She asks one riddle a night. If you are stuck she gives a little hint. My father says she still keeps some very old maps…'] },
    { id: 'race', name: 'Camel race', icon: 'pt_race', unlockDay: 7, who: 'juma',
      where: 'The race board in the Souq Village, to the sand track outside the oasis', when: 'Fridays 15:00 – 19:00',
      reward: '1st 150, 2nd 90, 3rd 50 coins and a trophy for your shelf',
      hint: 'On some day of the week the whole village goes out to the dunes…',
      lines: ['{camel} is strong enough to race now! Every Friday afternoon we race on the sand track outside the oasis.',
        'Tap left and right in rhythm to keep her pace, watch her stamina, and dash on the straight parts. A happy, well-fed camel runs a little faster.'] },
    { id: 'luqaimat', name: 'Luqaimat & gahwa', icon: 'pt_luqaimat', unlockDay: 10, who: 'hessa',
      where: 'The frying stand next to Hessa\'s tea stand in the Souq Village', when: 'Thursdays 09:00 – 17:00',
      reward: 'Coins for every plate you serve',
      hint: 'Hessa will need a helper on busy days…',
      lines: ['Thursdays are so busy at my stand! From now on, will you help me? There is a frying stand next to mine.',
        'Fry the luqaimat golden — not pale, not burnt — and pour the gahwa without spilling. Every plate you serve is yours to sell.'] },
    { id: 'treasures', name: 'Old treasures', icon: 'pt_treasure', unlockDay: 0, needsMap: true, who: 'saeed',
      where: 'Around the oasis, where the old map pieces show (dig with the shovel)', when: 'Any time',
      reward: '40 coins a find, the Oasis Museum shelf in your tent; 100 more for all four',
      hint: 'Some evenings, a right answer brings something old and folded…',
      lines: ['An old map piece! My grandfather told of things buried around the oasis long ago.',
        'Take this shovel — it is in your item bar now. Dig where the map shows. What you find goes on the museum shelf in your tent.'] }
  ];
  OD.PASTIME = {};
  OD.PASTIMES.forEach(function (p) { OD.PASTIME[p.id] = p; });

  /* ---------- 1. falconry ---------- */
  OD.FALCON2 = {
    name: 'Sahm',                     // Uncle Saeed's falcon ("arrow")
    hours: [6, 18.5],
    rounds: 3,
    spot: { area: 'path', x: 17, y: 2 },          // the perch at the desert edge
    circle: { cx: 120, cy: 60, rx: 74, ry: 30 },  // the falcon's circle on the mini-game screen (pixels)
    speed: [1.75, 1.65, 1.55, 1.45, 1.35],        // how fast she circles at levels 1-5 (radians a second)
    window: [0.34, 0.39, 0.44, 0.49, 0.54],       // how wide the glowing ring is at levels 1-5 (radians)
    hoodBonus: 0.06,                              // a falcon hood keeps her calm: a wider ring
    perfect: 0.4,                                 // the middle 40% of the ring is "perfect"
    swingTime: 0.7,                               // hold this long for a full swing (seconds)
    swingNeed: 0.55,                              // the swing must be at least this strong
    laps: 3,                                      // after 3 laps without a release she lands (a miss)
    points: { good: 10, perfect: 20 },            // multiplied by the combo (1, 2, 3)
    coinsBase: 10, coinsPerPoint: 1 / 3,          // coins = base + points / 3 (once a day)
    xpPerSession: 1, xpPerCatch: 1,               // training: every session (not only the first of the day)
    levelXp: [0, 4, 10, 18, 28],                  // xp needed for levels 1-5
    perchSpot: { area: 'farm', x: 8, y: 2 }       // the falcon perch decoration (level 5)
  };

  /* ---------- 2. the camel race ---------- */
  OD.RACE2 = {
    day: 'Friday', hours: [15, 19],
    spot: { area: 'village', x: 18, y: 11 },      // the race board (the way out to the sand track)
    length: 450,                                  // metres
    straights: [[0, 120], [200, 330], [380, 450]],// dash only here; the rest are bends
    beat: 0.42,                                   // seconds between rhythm beats
    beatWindow: 0.08,                             // a tap this close to a beat is "in rhythm" (seconds)
    baseSpeed: 7, paceSpeed: 6,                   // speed = (base + pace × paceSpeed) × (1 + bonus)  (m/s)
    paceGood: 0.22, paceOff: 0.08, paceStumble: -0.12, paceDecay: 0.3,   // in rhythm she reaches full pace in about 4 s
    tapCost: 3, staminaRegen: 9, tiredFor: 2.5, tiredPace: 0.3,     // tapping in rhythm (2.4 a second) never tires her; mashing does
    dash: { speed: 5, time: 1.2, cost: 30 },
    bonus: { happy: 0.03, fed: 0.02, affection: 0.01 },   // up to +6% for a happy, fed camel with hearts
    rivals: [{ name: 'Barq', color: '#8a6a4a', speed: 11.2 }, { name: 'Ghazala', color: '#d9b07a', speed: 10.6 }, { name: 'Sahab', color: '#a8a0a0', speed: 10.0 }],
    prizes: [150, 90, 50, 10],                    // 1st, 2nd, 3rd, 4th (a thank-you for taking part)
    trophies: ['Gold cup', 'Silver cup', 'Bronze cup']
  };

  /* ---------- 3. souq haggling ---------- */
  OD.HAGGLE2 = {
    basket: 6,                                    // a full basket: 6 of one crop
    maxBonus: 0.2,                                // a good haggle: up to 20% over the normal price
    rounds: 3,
    patience: 3,                                  // starting patience (plus how well the trader knows you)
    raise: { polite: 0.05, firm: 0.08, joke: 0.06 },
    replies: {
      polite: ['Your goods are always fair, uncle. Could you do a little better for a friend?', 'With respect, this basket was picked this morning.', 'May your stall always be busy — maybe a little more?'],
      firm: ['These are the best in the oasis. I want a better price.', 'I know what they are worth. Raise it, please.', 'Another trader would pay more. Your last offer?'],
      joke: ['If I eat them all myself, my camel will be jealous!', 'These tomatoes told me they are worth more!', 'My camel carried them here — she wants a raise too!']
    },
    /* each trader: what they like (patience change per reply) and how they talk */
    traders: {
      saeed: { name: 'Uncle Saeed', mood: { polite: 1, firm: -1, joke: 0 }, likes: 'polite words',
        offer: '"For a full basket? {fair} coins, a fair price."', up: '"Hmm… {offer}, because you ask so nicely."', down: '"Easy, easy, my friend. {offer}."',
        rude: '"Let us keep it simple: the normal price, {fair}."', back: ['"Ah, my polite friend!"', '"Welcome back, farmer."', '"You again! Be gentle with an old man."'] },
      hessa: { name: 'Hessa', mood: { polite: 0, firm: -1, joke: 1 }, likes: 'a good laugh',
        offer: '"I can give {fair} for the basket."', up: '"Ha! You make me laugh. {offer}!"', down: '"Oh, so serious today… {offer}."',
        rude: '"I am too busy to argue. The normal price, {fair}."', back: ['"The funny farmer is back!"', '"Hello again, farmer."', '"No arguing today, yes?"'] },
      ummkhalid: { name: 'Umm Khalid', mood: { polite: 0, firm: 1, joke: -1 }, likes: 'straight talk',
        offer: '"{fair} coins. That is my offer."', up: '"You know your goods. {offer}."', down: '"Jokes do not fill a fish basket. {offer}."',
        rude: '"Enough. The normal price: {fair}."', back: ['"A farmer who speaks plainly — good."', '"You again. Speak plainly."', '"Hm. No games today."'] },
      rashid: { name: 'Rashid', mood: { polite: 1, firm: 0, joke: -1 }, likes: 'good manners', onlyWhenHere: true,
        offer: '"For the caravan road… {fair} coins."', up: '"Such manners! {offer}, then."', down: '"The road teaches patience. {offer}."',
        rude: '"Let us not quarrel. The normal price, {fair}."', back: ['"My courteous friend!"', '"Peace be upon you, farmer."', '"Let us be calm this time."'] }
    }
  };

  /* ---------- 4. majlis riddles (our own writing, in the traditional style) ---------- */
  OD.MAJLIS2 = {
    hours: [18.5, 21.5],
    elder: 'storyteller',                         // Grandmother Shamsa
    coins: 10, coinsHint: 6, coinsTry: 4,         // right first time / right after a hint / just for coming
    friendship: 15, friendshipHint: 8,            // for the friends sitting in the majlis
    mapOn: [1, 3, 5, 7]                           // the 1st, 3rd, 5th and 7th right answers bring a map piece
  };
  OD.RIDDLES2 = [
    { id: 'palm', q: 'I wear a green crown, my children hang in golden bunches, and I drink with my feet. Who am I?', a: ['A date palm', 'A ghaf tree', 'A tent pole'], ok: 0, hint: 'You pick my rutab in summer.' },
    { id: 'gahwa', q: 'I sleep in a brass pot, wake on the fire, and greet every guest before the host speaks. What am I?', a: ['Mint tea', 'Arabic coffee', 'Well water'], ok: 1, hint: 'The guest shakes the little cup when they have had enough.' },
    { id: 'dallah', q: 'I have a long beak but no voice; I hold the coffee but never drink it. What am I?', a: ['A falcon', 'A coffee pot', 'A water skin'], ok: 1, hint: 'Look at the tray in the majlis.' },
    { id: 'falaj', q: 'I run all day without legs, I never leave my bed, and every field waits for its turn with me. What am I?', a: ['The wind', 'The falaj water', 'A camel'], ok: 1, hint: 'Khalfan keeps my turns.' },
    { id: 'falcon', q: 'Hooded I am quiet, unhooded I am the wind; I come back to the glove and never to a cage. What am I?', a: ['A falcon', 'A dove', 'A kite'], ok: 0, hint: 'Uncle Saeed lends you one.' },
    { id: 'camel', q: 'I am a ship with no sea beneath me; I carry the caravan over golden waves. What am I?', a: ['A boat', 'A cart', 'A camel'], ok: 2, hint: 'You have one with a name.' },
    { id: 'pearl', q: 'I am born in the sea, I sleep in a shell, and the diver holds his breath for me. What am I?', a: ['A pearl', 'A fish', 'A shell'], ok: 0, hint: 'Umm Khalid\'s husband sings about me.' },
    { id: 'luqaimat', q: 'Dropped into hot oil I come out golden; dressed in date syrup, every child smiles at me. What am I?', a: ['Bread', 'Luqaimat', 'Harees'], ok: 1, hint: 'Small, round and sweet.' },
    { id: 'shadow', q: 'I tell the time without a face: short at noon, long when it is time to go home. What am I?', a: ['A sundial bell', 'A shadow', 'A palm frond'], ok: 1, hint: 'Stand in the sun and look down.' },
    { id: 'dune', q: 'The more the wind takes from me, the more I grow somewhere else. What am I?', a: ['A sand dune', 'A cloud', 'A rope'], ok: 0, hint: 'Look past the edge of the oasis.' },
    { id: 'tent', q: 'I am a house that travels; I have a door but no key, and camels carry me to new places. What am I?', a: ['A caravan', 'A tent', 'A saddle'], ok: 1, hint: 'You sleep in one every night.' },
    { id: 'ghaf', q: 'My roots drink deep below the sand; on the hottest road my thorny arms still give shade. What am I?', a: ['A rock', 'A ghaf tree', 'An umbrella'], ok: 1, hint: 'Rest under me on the Oasis Path.' },
    { id: 'dibs', q: 'Pressed from the palm\'s children and kept in jars, I am a sweet dark river. What am I?', a: ['Date syrup', 'Honey', 'Ink'], ok: 0, hint: 'Luqaimat love me.' },
    { id: 'suhail', q: 'When I rise low in the south before dawn, farmers smile: the great heat is breaking. What am I?', a: ['The moon', 'Suhail', 'A lantern'], ok: 1, hint: 'A star with a name.' }
  ];

  /* ---------- 5. old treasures: 4 map pieces lead to 4 buried things ---------- */
  OD.TREASURE2 = {
    coinsPerFind: 40, allBonus: 100,
    finds: [
      { id: 'jar', name: 'Pottery jar', icon: 'mus_jar', spot: { area: 'farm', x: 12, y: 13 }, clue: 'By the south fence, three steps east of the little shrub.',
        story: 'A round clay jar with a thumb-print near the rim. Someone kept dates cool in it long before your tent stood here.' },
      { id: 'coins', name: 'Old coins', icon: 'mus_coins', spot: { area: 'path', x: 6, y: 4 }, clue: 'West of the ghaf tree, just above the middle road.',
        story: 'Three thin silver coins worn smooth. A trader once paid for water here and wished the well a long life.' },
      { id: 'pearl', name: 'A pearl', icon: 'mus_pearl', spot: { area: 'village', x: 14, y: 13 }, clue: 'The open sand south of the caravan rug.',
        story: 'A small, perfect pearl in a scrap of red cloth — a diver\'s gift to his mother, carried inland and never sold.' },
      { id: 'dallah', name: 'Brass coffee pot', icon: 'mus_dallah', spot: { area: 'path', x: 14, y: 12 }, clue: 'South of the falaj, between the palm and the rock.',
        story: 'A brass dallah with a dented beak. The elders say it poured gahwa at the very first majlis of the oasis.' }
    ]
  };

  /* ---------- 6. luqaimat & gahwa ---------- */
  OD.LUQ = {
    day: 'Thursday', hours: [9, 17],
    spot: { area: 'village', x: 3, y: 4 },        // the frying stand next to Hessa's tea stand
    plates: 3, balls: 4,
    fryRate: 0.55,                                // how fast a ball browns (0 raw … 1 brown … 1.3 burnt)
    golden: [0.55, 0.85], burnt: 1.0, autoOut: 1.3,
    pourRate: 0.5,                                // how fast the cup fills (0 … 1 full)
    pourPerfect: [0.6, 0.78], pourOk: [0.48, 0.88], spill: 0.92,
    points: { golden: 3, near: 1, burnt: 0, pourPerfect: 3, pourOk: 1, spill: 0 },
    platePrice: 5,                                // a plate sells for 5 + its points (up to 20)
    visitors: ['juma', 'moza', 'khalid', 'obaid', 'ummkhalid', 'khalfan']
  };

  /* ---------- texts ---------- */
  var TXT = {
    pastimesBtn: 'Pastimes', pastimesTitle: 'Journal · Pastimes', pastimesTab: 'Pastimes',
    pastimesNote: 'Short, optional pastimes around the farm. Each takes under two minutes, pays its reward once a day, and you can close it any time without losing anything.',
    ptComing: 'Coming soon', ptLocked: 'Opens on day {d}', ptOnceDay: 'Reward already paid today — this one is just for fun.',
    ptNew: 'New pastime: {name}!', shovel: 'Shovel', hintShovel: 'Dig here', hintFalcon: 'Fly Sahm', hintRace: 'Camel race', hintRiddle: 'Majlis riddle',
    hintLuq: 'Fry luqaimat', hintPerch: 'Look at Sahm', shelfBtn: 'Shelf & museum', shelfTitle: 'Your shelf'
  };
  Object.keys(TXT).forEach(function (k) { OD.TEXT[k] = TXT[k]; });
})(window.OD);
