/* Oasis Days — v4.4 "The Shade House": all numbers and texts. Logic and pictures: shade.js.
 * The shade house stands over the two right-hand beds of the lower field (farm tiles 15-17 x 16-21);
 * you build it, step by step, at its post (map letter m on the farm, tile 18,15). */
(function (OD) {
  'use strict';
  OD.SHADE = {
    area: 'farm', x0: 15, y0: 16, w: 3, h: 6,          // the roof: exactly two beds of the lower field
    post: { x: 18, y: 15 },
    steps: [
      { id: 'roof', name: 'Shade house', coins: 150, wood: 6, stone: 0,
        says: 'A roof of palm fronds over the two beds beside this post. In summer, spring and autumn crops grow under it too, and on a hot day one watering is enough.' },
      { id: 'barjeel', name: 'Barjeel (wind catcher)', coins: 250, wood: 6, stone: 8,
        says: 'A tall wind catcher that pulls the cool breeze down under the roof. Then winter crops grow there in summer too.' },
      { id: 'jar', name: 'Misting jar', coins: 180, wood: 0, stone: 4,
        says: 'A big clay jar that breathes a fine, cool mist. Every morning it waters the plants under the roof.' }
    ],
    /* in summer, under the roof, crops of these seasons grow too (by the step you have built) */
    grows: { 1: ['spring', 'autumn'], 2: ['spring', 'autumn', 'winter'] }
  };

  var TXT = {
    hintShade: 'Shade house', shadeOnly: 'grows now under your shade house only', shadeShop: 'For your shade house: seeds that grow under its roof this summer.',
    shadeBuilt: 'The {name} is built!',
    shadeNoMoney: 'Not enough yet: {need}.',
    shadeIdea: 'Uncle Saeed: "The great heat is here. A shade house of palm fronds would keep your crops growing all summer. Its post waits by the lower field."',
    shadeSummer: 'Summer has come. Under your shade house, spring and autumn crops grow{winter}. The souq sells their seeds this season.',
    shadeSummerWinter: ', and winter crops too',
    shadeMist: 'The misting jar watered {n} plants under the shade house.',
    shadeSign: 'A post and a pile of palm fronds. Here a shade house can be built over the two beds beside it.'
  };
  Object.keys(TXT).forEach(function (k) { OD.TEXT[k] = TXT[k]; });
})(window.OD);
