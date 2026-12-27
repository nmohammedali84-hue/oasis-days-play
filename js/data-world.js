/* Oasis Days — v1.4 "Living World" data: the villagers and their days, friendship and
 * gifts, the lively souq, the small optional activities, collections, lore and the
 * surprises. Logic: world.js (people, life, friendship, surprises) and activities.js
 * (the mini-games and their windows). See HOW_TO_EDIT.txt.
 *
 * A schedule is a list of  [hour, place, x, y, what]  — from that hour on the person walks
 * to tile (x, y) in that place and does `what`:
 *   'home'  goes inside (hidden)        'work'  stands at their work spot
 *   'eat'   has a meal                  'field' works a small field (hoe / water / harvest)
 *   'majlis' sits in the evening majlis 'play'  runs around      'falcon' trains a falcon
 * In a sandstorm everybody stays inside. */
(function (OD) {
  'use strict';

  OD.WEEKDAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  OD.weekday = function (day) { return OD.WEEKDAYS[((day - 1) % 7 + 7) % 7]; };

  /* ---------- the four new villagers (Saeed, Hessa, Rashid, Khalfan and Obaid are in data.js) ---------- */
  var NEW_PEOPLE = {
    juma: { name: 'Juma', role: 'farmer on the Oasis Path', chat: ['My grandfather planted these rows. I just keep them happy.', 'Water at dawn, rest at noon — the desert teaches patience.', 'If your tomatoes split, you watered too much after a dry day.', 'Race day is Friday! My camel is slow, but she has a big heart.'] },
    moza: { name: 'Moza', role: 'farmer on the Oasis Path', chat: ['Alfalfa grows back so quickly. My goats are always grateful.', 'Have you seen my goat? She wanders whenever the wind changes.', 'A farmer\'s hands are never clean, and never empty.', 'Mint by the water, melons in the sun. That is the old rule.'] },
    ummkhalid: { name: 'Umm Khalid', role: 'sells dried fish at the souq', chat: ['Dried fish from the coast! My husband brings it on the caravan road.', 'My son Khalid talks about falcons from morning to night.', 'Salt, sun and patience — that is how fish keeps all year.', 'When the sea is calm, my husband sings the old pearling songs.'] },
    khalid: { name: 'Khalid', role: 'a boy who loves falcons', chat: ['One day I will have the fastest falcon in the whole oasis!', 'A falcon needs trust, not shouting. Uncle Khalfan says so.', 'Come to the Oasis Path in the afternoon — we can fly my falcon together!', 'Did you know a falcon can see a beetle from very high up?'] },
    merchant: { name: 'Bader', role: 'a travelling merchant', chat: ['Goods from far away — the road was long, the prices are fair!', 'I will be gone by tomorrow. Look now, decide quickly!', 'This saffron crossed three deserts to reach you.'] },
    storyteller: { name: 'Grandmother Shamsa', role: 'a visiting storyteller', chat: ['Sit, child. Every grain of sand has a story.', 'Stories are like water: share them and nobody goes thirsty.'] }
  };
  Object.keys(NEW_PEOPLE).forEach(function (k) { OD.PEOPLE[k] = NEW_PEOPLE[k]; });

  /* ---------- daily schedules (hours are 0-24, a little past midnight = 24+) ---------- */
  OD.SCHEDULES = {
    saeed: [[5.5, 'village', 3, 3, 'home'], [6.5, 'village', 11, 3, 'work'], [12, 'village', 11, 3, 'eat'], [12.7, 'village', 11, 3, 'work'], [17.5, 'village', 8, 11, 'majlis'], [21.5, 'village', 3, 3, 'home']],
    hessa: [[5.5, 'village', 3, 3, 'home'], [7, 'village', 8, 4, 'work'], [18.5, 'village', 10, 11, 'majlis'], [21, 'village', 3, 3, 'home']],
    rashid: [[5, 'village', 12, 8, 'work'], [18.5, 'village', 10, 12, 'majlis'], [21.5, 'village', 12, 8, 'work']],
    khalfan: [[5, 'falaj', 6, 4, 'work'], [12, 'falaj', 5, 5, 'eat'], [12.7, 'falaj', 6, 4, 'work'], [17.5, 'village', 7, 12, 'majlis'], [21, 'falaj', 3, 4, 'home']],
    obaid: [[5, 'village', 17, 4, 'home'], [6.5, 'village', 17, 5, 'work'], [12, 'village', 17, 6, 'eat'], [12.7, 'village', 17, 5, 'work'], [18, 'village', 11, 12, 'majlis'], [21.5, 'village', 17, 4, 'home']],
    juma: [[5.5, 'village', 18, 2, 'home'], [6, 'path', 13, 4, 'field'], [12, 'path', 9, 3, 'eat'], [13, 'path', 13, 4, 'field'], [17.5, 'village', 9, 12, 'majlis'], [21, 'village', 18, 2, 'home']],
    moza: [[5.5, 'village', 18, 2, 'home'], [6.5, 'path', 5, 9, 'field'], [12, 'path', 7, 3, 'eat'], [13, 'path', 5, 9, 'field'], [17, 'village', 18, 2, 'home']],
    ummkhalid: [[5.5, 'village', 1, 12, 'home'], [7, 'village', 4, 9, 'work'], [12, 'village', 4, 9, 'eat'], [12.7, 'village', 4, 9, 'work'], [18, 'village', 1, 12, 'home']],
    khalid: [[6.5, 'village', 1, 12, 'home'], [7.5, 'village', 10, 7, 'play'], [12.5, 'village', 4, 10, 'eat'], [13.5, 'path', 10, 9, 'falcon'], [17.5, 'village', 8, 12, 'majlis'], [20, 'village', 1, 12, 'home']],
    merchant: [[6, 'village', 16, 7, 'work'], [19.5, 'village', 16, 7, 'home']],
    storyteller: [[6, 'village', 7, 11, 'majlis'], [22, 'village', 7, 11, 'home']]
  };
  /* who can become a friend (5 hearts each) */
  OD.FRIENDS = ['saeed', 'hessa', 'rashid', 'khalfan', 'obaid', 'juma', 'moza', 'ummkhalid', 'khalid'];
  /* the small fields of the other farmers, on the Oasis Path (tiles) */
  OD.NEIGHBOUR_FIELDS = {
    juma: { area: 'path', tiles: [[11, 3], [12, 3], [13, 3], [14, 3]], crops: ['tomato', 'tomato', 'mint', 'mint'] },
    moza: { area: 'path', tiles: [[4, 8], [5, 8], [6, 8], [7, 8]], crops: ['alfalfa', 'alfalfa', 'watermelon', 'mint'] }
  };
  /* where things stand in the village */
  OD.VILLAGE_SPOTS = { majlis: { x: 7, y: 11, w: 4, h: 2 }, fishMat: { x: 2, y: 9 }, merchantCart: { x: 17, y: 7 }, raceBoard: { x: 18, y: 11 } };

  /* ---------- friendship ---------- */
  OD.FRIENDSHIP = {
    perHeart: 100, maxHearts: 5,
    talk: 20,                                         // talking once a day
    gift: { loves: 60, likes: 35, neutral: 15, dislikes: 5 },   // one gift a day; never negative
    majlis: 10
  };
  /* what everyone likes (item ids: crops, foods, dishes, goods). Not listed = neutral. */
  OD.GIFTS = {
    saeed: { loves: ['harees', 'dates'], likes: ['tomato', 'luqaimat', 'mintTea'], dislikes: ['alfalfa'] },
    hessa: { loves: ['mintTea', 'luqaimat'], likes: ['mint', 'honey', 'sadu'], dislikes: ['fish'] },
    rashid: { loves: ['saffron', 'sadu'], likes: ['dates', 'watermelon'], dislikes: ['mint'] },
    khalfan: { loves: ['dates', 'harees'], likes: ['mintTea', 'okra'], dislikes: ['honey'] },
    obaid: { loves: ['harees', 'fish'], likes: ['luqaimat', 'watermelon'], dislikes: ['mint'] },
    juma: { loves: ['watermelon'], likes: ['dateSnack', 'okra', 'harees'], dislikes: ['sadu'] },
    moza: { loves: ['alfalfa', 'honey'], likes: ['mint', 'luqaimat'], dislikes: ['fish'] },
    ummkhalid: { loves: ['saffron', 'luqaimat'], likes: ['tomato', 'sadu'], dislikes: ['okra'] },
    khalid: { loves: ['luqaimat', 'honey'], likes: ['watermelon', 'dateSnack'], dislikes: ['okra'] }
  };
  /* the reward for each heart (1..5): coins, seeds, a recipe, a story (lore page), a discount, an item */
  OD.HEART_REWARDS = {
    saeed: [{ kind: 'story', id: 'falajOld' }, { kind: 'recipe', id: 'harees' }, { kind: 'discount', pct: 10, text: 'Seeds 10% cheaper at his stall' }, { kind: 'seeds', crop: 'okra', n: 3 }, { kind: 'coins', n: 150 }],
    hessa: [{ kind: 'item', id: 'honey', n: 1 }, { kind: 'story', id: 'teaCup' }, { kind: 'coins', n: 60 }, { kind: 'seeds', crop: 'mint', n: 6 }, { kind: 'coins', n: 120 }],
    rashid: [{ kind: 'item', id: 'saffron', n: 1 }, { kind: 'story', id: 'caravanRoad' }, { kind: 'seeds', crop: 'okra', n: 4 }, { kind: 'coins', n: 100 }, { kind: 'item', id: 'thread', n: 6 }],
    khalfan: [{ kind: 'story', id: 'falajTurns' }, { kind: 'item', id: 'thread', n: 4 }, { kind: 'coins', n: 80 }, { kind: 'story', id: 'grandfather' }, { kind: 'coins', n: 150 }],
    obaid: [{ kind: 'coins', n: 40 }, { kind: 'story', id: 'forgeFire' }, { kind: 'item', id: 'hood', n: 1 }, { kind: 'coins', n: 100 }, { kind: 'coins', n: 150 }],
    juma: [{ kind: 'seeds', crop: 'tomato', n: 3 }, { kind: 'story', id: 'oldRows' }, { kind: 'seeds', crop: 'watermelon', n: 2 }, { kind: 'coins', n: 80 }, { kind: 'seeds', crop: 'dates', n: 1 }],
    moza: [{ kind: 'seeds', crop: 'alfalfa', n: 6 }, { kind: 'item', id: 'honey', n: 1 }, { kind: 'story', id: 'goatSong' }, { kind: 'coins', n: 80 }, { kind: 'seeds', crop: 'watermelon', n: 3 }],
    ummkhalid: [{ kind: 'item', id: 'fish', n: 2 }, { kind: 'item', id: 'flour', n: 4 }, { kind: 'story', id: 'pearlSong' }, { kind: 'coins', n: 80 }, { kind: 'item', id: 'saffron', n: 2 }],
    khalid: [{ kind: 'story', id: 'falconEyes' }, { kind: 'coins', n: 30 }, { kind: 'item', id: 'hood', n: 1 }, { kind: 'story', id: 'falconName' }, { kind: 'coins', n: 100 }]
  };

  /* ---------- goods: things to buy, cook with or give ---------- */
  OD.GOODS = {
    flour: { name: 'Flour', price: 6, desc: 'For luqaimat.' },
    wheat: { name: 'Wheat', price: 5, desc: 'For harees.' },
    ghee: { name: 'Ghee', price: 8, desc: 'For harees.' },
    fish: { name: 'Dried fish', price: 10, desc: 'Umm Khalid\'s dried fish. A good gift.' },
    honey: { name: 'Honey', price: 20, desc: 'Sidr honey. A lovely gift.' },
    saffron: { name: 'Saffron', price: 30, desc: 'Precious threads. A fine gift.' },
    thread: { name: 'Wool thread', price: 4, desc: 'For Sadu weaving (2 per piece).' },
    hood: { name: 'Falcon hood', price: 60, desc: 'Your falcon stays calm: an easier catch.' }
  };
  /* what the souq stall sells on each day of the week (on top of seeds and feed) */
  OD.GOODS_BY_DAY = {
    Saturday: ['flour', 'wheat', 'thread'], Sunday: ['flour', 'ghee', 'honey'], Monday: ['wheat', 'ghee', 'thread'],
    Tuesday: ['flour', 'wheat', 'honey'], Wednesday: ['ghee', 'thread', 'saffron'], Thursday: ['flour', 'wheat', 'ghee', 'thread'], Friday: ['honey', 'saffron', 'thread']
  };
  /* the travelling merchant (random days, and always on a "rare caravan" day) */
  OD.MERCHANT = { chance: 0.22, goods: [{ id: 'saffron', price: 26 }, { id: 'hood', price: 55 }, { id: 'honey', price: 16 }, { seeds: 'okra', n: 3, price: 30 }, { relic: 'map', price: 45 }] };

  /* ---------- cooking ---------- */
  OD.DISHES = {
    luqaimat: { name: 'Luqaimat', energy: 25, sell: 45, needs: { flour: 1, dates: 2 }, desc: 'Sweet dumplings with date syrup.' },
    harees: { name: 'Harees', energy: 40, sell: 70, needs: { wheat: 2, ghee: 1 }, desc: 'Slow-cooked wheat, rich and warming.' },
    mintTea: { name: 'Mint tea', energy: 15, needs: { mint: 2 }, food: true, desc: 'From your own mint (goes with your food).' },
    milkTea: { name: 'Milky mint tea', energy: 25, sell: 35, needs: { mint: 1, milk: 1 }, desc: 'Fresh mint with warm milk from your cows (v1.7 barn).' }
  };
  OD.RECIPES_START = { luqaimat: true, mintTea: true, harees: false, milkTea: true };

  /* ---------- Sadu weaving ---------- */
  OD.WEAVE = { threads: 2, sell: { sadu: 60, strip: 25 }, colours: ['#b8322a', '#1e1a18', '#efe6d4', '#d9a441'], rows: 2, cells: 8, maxDecor: 3 };

  /* ---------- falconry and the camel race (v1.4; kept for reading older saves and the race board —
   *            v1.9 plays them as Pastimes with the numbers in data-pastimes.js) ---------- */
  OD.FALCONRY = { rounds: 3, coinsPerCatch: 15, xpPerLevel: 5, maxLevel: 5, hours: [13.5, 17.5] };
  OD.RACE = { day: 'Friday', hours: [15, 19], prizes: [120, 60, 30, 10], rivals: [{ name: 'Barq', color: '#8a6a4a' }, { name: 'Ghazala', color: '#d9b07a' }, { name: 'Sahab', color: '#a8a0a0' }] };

  /* ---------- the majlis: riddles and heritage stories (original) ---------- */
  OD.MAJLIS = { hours: [18.5, 21.5], coins: 15 };
  OD.RIDDLES = [
    { q: 'I drink in the morning and give shade at noon, I wear my fruit like a crown. What am I?', a: ['A date palm', 'A tent', 'A well'], ok: 0 },
    { q: 'I have no feet, yet I travel the whole oasis, and every field waits for my turn. What am I?', a: ['The wind', 'The falaj water', 'A camel'], ok: 1 },
    { q: 'The more of me you take, the more you leave behind in the sand. What am I?', a: ['Dates', 'Footsteps', 'Coins'], ok: 1 },
    { q: 'I am full of holes, yet I hold the coffee. What am I?', a: ['A coffee strainer of palm fibre', 'A clay jar', 'A basket'], ok: 0 },
    { q: 'I carry a house on my back across the dunes and never complain. Who am I?', a: ['A tortoise', 'A camel', 'A falcon'], ok: 1 },
    { q: 'I am woven in red, black and white, and I keep the desert wind outside. What am I?', a: ['A Sadu tent wall', 'A fishing net', 'A rope'], ok: 0 },
    { q: 'I rise in the south when the summer heat breaks. Which star am I?', a: ['Suhail', 'Al-Jadi', 'The moon'], ok: 0 },
    { q: 'I am poured three times for a guest, and the cup is shaken when they have had enough. What am I?', a: ['Water', 'Arabic coffee', 'Milk'], ok: 1 }
  ];
  OD.STORIES = [
    { title: 'The night of the dry falaj', text: 'Long ago the falaj stopped flowing. The families dug by lantern light, singing to keep their spirits up, until the water laughed its way back to the fields.', q: 'What did the families do to keep their spirits up?', a: ['They sang', 'They slept', 'They left'], ok: 0 },
    { title: 'The pearl and the patient diver', text: 'A young diver came home with empty hands for forty days. On the forty-first, he found a pearl as round as the moon — and gave half of it to the crew who had waited with him.', q: 'What did the diver do with his luck?', a: ['He hid it', 'He shared it', 'He sold it at once'], ok: 1 },
    { title: 'The falcon who came back', text: 'A falcon flew away in a storm. Its young owner waited by the same rock every evening, calling softly. On the seventh evening, the falcon landed on his arm as if it had never left.', q: 'What brought the falcon back?', a: ['Shouting', 'Patience and trust', 'Fresh meat'], ok: 1 },
    { title: 'The guest in the sandstorm', text: 'A stranger knocked during a sandstorm. The poorest family in the oasis gave him their only blanket. In the morning he was gone — and a new well was dug beside their house.', q: 'What did the poorest family give the stranger?', a: ['Their only blanket', 'Their camel', 'Nothing'], ok: 0 }
  ];
  /* lore pages (stories from friends, the majlis and the stars) */
  OD.LORE = {
    falajOld: { title: 'Uncle Saeed: the old falaj', text: 'When I was a boy, the falaj ran so strong we raced leaves along it. Every family had its hour of water, and nobody ever took more than their turn.' },
    teaCup: { title: 'Hessa: the tea cup', text: 'My mother said a cup of tea is a small promise: "Sit, you are welcome here." That is why I never let a cup stay empty.' },
    caravanRoad: { title: 'Rashid: the caravan road', text: 'Seventeen wells between the coast and the mountains. A good trader knows each one by the taste of its water.' },
    falajTurns: { title: 'Khalfan: why the water is shared', text: 'The water belongs to the oasis, not to one man. The turns are how neighbours stay neighbours.' },
    grandfather: { title: 'Khalfan: my grandfather\'s chisel', text: 'He cut the first stones of this channel with one iron chisel. I keep it wrapped in cloth above my door.' },
    forgeFire: { title: 'Obaid: the forge fire', text: 'Iron is honest. It tells you when it is ready — it turns the colour of the sunset.' },
    oldRows: { title: 'Juma: the old rows', text: 'These rows bend a little to the left. My grandfather planted them following the shade of one palm. The palm is gone; the rows remember.' },
    goatSong: { title: 'Moza: the goat song', text: 'Goats come home if you sing the same three notes every evening. Mine are better at music than I am.' },
    pearlSong: { title: 'Umm Khalid: the pearling song', text: 'When the boats left for the pearl banks, the whole shore sang. The song was a rope between the sea and the land.' },
    falconEyes: { title: 'Khalid: falcon eyes', text: 'A falcon can see a beetle from very high up. Khalid wants eyes like that, "to find lost goats before Moza does".' },
    falconName: { title: 'Khalid: a name for a falcon', text: 'Khalid named his falcon "Barq", lightning — "because she is fast and she is loud".' },
    star_jadi: { title: 'Al-Jadi, the steady star', text: 'Al-Jadi hardly moves while the sky turns around it. Travellers kept it in front of them to walk north.' },
    star_suhail: { title: 'Suhail, the herald', text: 'When Suhail first shines low in the south before dawn, the worst of the summer heat is broken and the dates are nearly ripe.' },
    star_thurayya: { title: 'Al-Thurayya, the little cluster', text: 'Farmers watched the little cluster to know the seasons for planting and for the hottest days.' },
    star_nash: { title: 'Banat Na\'sh, the seven bright stars', text: 'Seven bright stars circle the north. Their pointer stars lead the eye to Al-Jadi.' }
  };
  /* ---------- stargazing: connect the stars in order ---------- */
  OD.STARS = [
    { id: 'jadi', name: 'Al-Jadi', pts: [[240, 60], [215, 85], [195, 115], [205, 150]] },
    { id: 'suhail', name: 'Suhail', pts: [[120, 200], [150, 180], [180, 190], [210, 175]] },
    { id: 'thurayya', name: 'Al-Thurayya', pts: [[330, 90], [345, 80], [358, 92], [344, 104], [332, 104]] },
    { id: 'nash', name: 'Banat Na\'sh', pts: [[60, 70], [90, 60], [120, 70], [145, 85], [160, 115], [195, 110], [190, 80]] }
  ];
  OD.STAR_HOURS = { from: 19.5, to: 28 };     // after 19:30 and before 04:00

  /* ---------- buried treasures: found while hoeing ---------- */
  OD.TREASURES = {
    chance: 0.06,
    sets: [
      { id: 'coins', name: 'Old coins', reward: 60, items: [{ id: 'coin1', name: 'Copper coin' }, { id: 'coin2', name: 'Silver coin' }, { id: 'coin3', name: 'Coin with a falcon' }] },
      { id: 'pottery', name: 'Pottery', reward: 60, items: [{ id: 'pot1', name: 'Painted shard' }, { id: 'pot2', name: 'Lamp handle' }, { id: 'pot3', name: 'Small blue bead' }] },
      { id: 'shells', name: 'Shells', reward: 60, items: [{ id: 'shell1', name: 'Cowrie shell' }, { id: 'shell2', name: 'Spiral shell' }, { id: 'shell3', name: 'Pearl oyster' }] },
      { id: 'relics', name: 'Relics', reward: 100, items: [{ id: 'map', name: 'Old map piece' }, { id: 'bell', name: 'Camel bell' }, { id: 'ring', name: 'Silver ring' }] }
    ]
  };

  /* ---------- surprises: every 2-3 days ---------- */
  OD.EVENTS = {
    caravan: { name: 'A rare caravan', news: 'A rare caravan has stopped in the village! The merchant Bader has unusual goods today.' },
    wedding: { name: 'A village wedding', news: 'There is a wedding in the village tonight! Music, lanterns and food for everyone — come to the majlis after sunset.' },
    goat: { name: 'A lost goat', news: 'Moza\'s goat has wandered off again. If you see her, bring the good news to Moza\'s field on the Oasis Path!' },
    storyteller: { name: 'A visiting storyteller', news: 'Grandmother Shamsa the storyteller is visiting! She sits in the majlis all day.' }
  };
  OD.EVENT_GAP = [2, 3];

  /* ---------- the lively souq ---------- */
  OD.SOUQ_CALLS = {
    saeed: ['Fresh seeds! Mint, tomato, melon!', 'Alfalfa for your camel, the best in the oasis!', 'Come, come — today\'s seed is cheaper!'],
    hessa: ['Mint tea! Hot and sweet!', 'Dates for the road!', 'A cup of tea for a tired farmer?'],
    ummkhalid: ['Dried fish from the coast!', 'Salted and sun-dried — keeps all year!', 'Fish for harees? Fish for the guests?'],
    rashid: ['Rare seeds from far away!', 'Saddles fit for a queen camel!'],
    merchant: ['Saffron! Honey! Treasures from the road!', 'Only today — tomorrow I am gone!'],
    kid: ['Catch me!', 'You\'re it!', 'Ha ha!', 'Not fair!']
  };
  OD.GREETINGS = { morning: 'Good morning, {name}!', day: 'Peace be upon you, {name}!', evening: 'Good evening, {name}!', night: 'Sleep well, {name}.' };

  /* ---------- texts ---------- */
  var TXT = {
    activitiesBtn: 'Activities',
    activitiesTitle: 'Things to do today',
    activitiesNote: 'Everything here is optional — just for fun and small rewards. Skip anything you like.',
    todayIdeas: 'Ideas for today',
    friendsTab: 'Friends', collectionTab: 'Collection', recordsTab: 'Records', landsTab: 'Lands',
    hearts: 'Friendship',
    giftBtn: 'Give a gift', giftTitle: 'A gift for {who}', giftNone: 'You have nothing to give right now.',
    giftDone: '{who} already had a gift from you today.',
    talkedToday: '(You have talked today.)',
    heartUp: '♥ {who}: friendship {n}/5! {reward}',
    gotRecipe: 'New recipe: {r}', gotStory: 'New story page: {t}', gotDiscount: '{t}',
    reactLoves: '{who} loves it! ♥♥', reactLikes: '{who} likes it. ♥', reactNeutral: '{who} says thank you.', reactDislikes: '{who} smiles politely.',
    cookBtn: 'Cook', weaveBtn: 'Weave Sadu', starsBtn: 'Look at the stars',
    kitchenTitle: 'Your kitchen', loomTitle: 'Sadu loom', starsTitle: 'Stargazing',
    falconTitle: 'Falconry', raceTitle: 'Camel race', haggleTitle: 'Haggling', majlisTitle: 'The majlis',
    treasureFound: 'You found something in the soil: {item}! (Collection)', setDone: 'Collection complete: {set}! +{n} coins',
    goatFound: 'You found Moza\'s goat! She thanks you: +{n} coins',
    weddingFeast: 'You join the wedding feast: +{e} energy, and everyone is happy!',
    merchantHere: 'Bader the travelling merchant is in the village today.',
    quickCook: 'Quick cook', quickWeave: 'Plain strip (quick)',
    plain: '{t}'
  };
  Object.keys(TXT).forEach(function (k) { OD.TEXT[k] = TXT[k]; });
})(window.OD);
