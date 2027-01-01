/* Oasis Days — v5.7 "The Map Maker": Wren, a map maker from far away, and the four pages of her map (logic: mapmaker.js, pictures: art-mapmaker.js).
 *   Each page: where it lies (the first free spot; any free tile if all are covered), the clue, the small job on its back.
 *   job: visit = stand near the tile (from = not before this hour)   bring = crops in your bag   photo = take a farm photo after you found the page */
(function (OD) {
  'use strict';
  OD.MAPMAKER = {
    openDay: 8, wren: { area: 'path', x: 5, y: 5 }, evening: 18, letterDays: 3, pay: 30,
    pages: [
      { area: 'path', name: 'the Oasis Path', title: 'The Oasis Path', spots: [[15, 10], [12, 8], [4, 9]], clue: 'The first page did not fly far. It is here on the Oasis Path.',
        job: { type: 'visit', area: 'path', x: 8, y: 2, r: 3, ask: 'How big is the old ghaf tree? Stand under it and look up.', short: 'Stand under the big ghaf tree', seen: 'It is so wide that a whole caravan can rest in its shade!' },
        thanks: 'A tree as wide as a caravan! I will draw it big, so that everybody finds the shade.' },
      { area: 'village', name: 'the Souq Village', title: 'The Souq Village', spots: [[9, 13], [6, 12], [13, 7]], clue: 'The wind carried the second page over the village wall. Somewhere in the Souq Village!',
        job: { type: 'bring', n: 2, ask: 'Map makers get hungry. Please bring me 2 of your crops.', short: 'Bring Wren 2 crops' },
        thanks: 'Mmm! This is the best food on my whole journey. Now I can draw all the little houses.' },
      { area: 'farm', name: 'your farm', title: 'Your farm', spots: [[27, 12], [22, 12], [25, 5]], clue: 'You will laugh. The third page landed on your own farm!',
        job: { type: 'photo', ask: 'I want to draw your farm just as it is. Please take a farm photo (Menu, then Farm photo).', short: 'Take a farm photo (Menu)' },
        thanks: 'What a lovely picture! I can see every field. Your farm gets the best place on the map.' },
      { area: 'falaj', name: 'the Falaj valley', title: 'The Falaj valley', spots: [[12, 12], [9, 9], [14, 10]], clue: 'The last page followed the water, up to the Falaj valley in the north.',
        job: { type: 'visit', area: 'falaj', x: 11, y: 2, r: 3, from: 19, ask: 'How does the water look at night? Stand by the wide water at the top of the valley after 19:00.', short: 'Stand by the wide water in the Falaj valley after 19:00', seen: 'The water is quiet and dark, and the night lies on it like a blanket.' },
        thanks: 'Quiet and dark, like a blanket... I will paint it in my deepest blue.' }
    ],
    meet: [
      'Oh, hello! I am Wren. I walk from land to land and draw maps.',
      'I was nearly done with the map of this oasis. Then came a big wind, and four pages flew away!',
      'You know every corner here. Will you help me find them? One page a day is enough.'
    ],
    end: [
      'Sit down by my lantern. Look: every page is back in its place.',
      'I have drawn many lands. But nobody ever helped me like you did. So your name is on this map too.',
      'I made it twice. One map goes with me, and one is for your farm. Tomorrow I walk on. Thank you, my friend!'
    ]
  };
  OD.DECOR.items.mapstand = { name: 'Wren\'s map', price: 0, tall: true, gift: true };
  OD.DECOR.order.push('mapstand');
  OD.PEOPLE.wren = { name: 'Wren', role: 'a map maker from far away' };
  OD.TEXT.hintWren = 'Talk to Wren'; OD.TEXT.hintPage = 'Pick up the page'; OD.TEXT.hintWrenMap = 'Look at the map';
  OD.TEXT.wrenCame = 'A traveller with a big roll of paper is resting on the Oasis Path, in the west. She looks a little sad. Go and say hello!';
  OD.TEXT.wrenPage = 'Wren is ready for the next page of her map. Visit her on the Oasis Path.';
  OD.TEXT.wrenLetter = 'A letter from Wren: "My map hangs in a big library now. Children stand in front of it and look for your farm!"';
  OD.STAT_LIST = OD.STAT_LIST.concat(['mapPages']);
})(window.OD);
