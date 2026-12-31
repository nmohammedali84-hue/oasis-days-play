/* Oasis Days — v5.5 "Make It Yours": the things for the farm, the shirts and the camel's blankets (logic: decor.js, pictures: art-decor.js).
 * A thing costs its price when you put it down; taking it back gives the whole price back.
 *   flat: you walk on it    open: you walk through it (gate, arch)    light: glows at night    tall: a smaller picture in the window *   loop: it moves; its movement repeats after this many seconds */
(function (OD) {
  'use strict';
  OD.DECOR = {
    max: 150,
    order: ['path', 'fence', 'gate', 'pot', 'sun', 'roses', 'lantern', 'bench', 'table', 'pinwheel', 'flags', 'arch', 'birdbath', 'statue'],
    items: {
      path: { name: 'Stepping stones', price: 4, flat: true }, fence: { name: 'White fence', price: 6 }, gate: { name: 'Garden gate', price: 15, open: true },
      pot: { name: 'Flower pot', price: 12 }, sun: { name: 'Sunflowers', price: 18, loop: 4.19, tall: true }, roses: { name: 'Rose bush', price: 20 },
      lantern: { name: 'Garden lantern', price: 40, loop: 1.26, light: true, tall: true }, bench: { name: 'Little bench', price: 45 }, table: { name: 'Tea table', price: 50, loop: 2 },
      pinwheel: { name: 'Pinwheel', price: 30, loop: 2.62, steps: 24, tall: true }, flags: { name: 'Flag pole', price: 35, loop: 1.57, tall: true }, arch: { name: 'Flower arch', price: 80, open: true, tall: true },
      birdbath: { name: 'Bird bath', price: 70, loop: 5.71 }, statue: { name: 'Stone camel', price: 120 }
    },
    /* bought shirts: colours of the game's own palette, dark to light */
    shirts: [
      { id: 'sunny', name: 'Honey gold', price: 80, ramp: ['e2', 'y0', 'y1', 'y2'] }, { id: 'sunset', name: 'Sunset orange', price: 80, ramp: ['r1', 'r2', 'r3', 'e7'] },
      { id: 'sky', name: 'Evening sky', price: 80, ramp: ['b1', 'b2', 'b3', 'w'] }, { id: 'leaf', name: 'Spring leaf', price: 80, ramp: ['g1', 'g2', 'g3', 'e8'] }
    ],
    blankets: [{ id: 'teal', name: 'Sea', hex: 't2', price: 60 }, { id: 'green', name: 'Palm', hex: 'g2', price: 60 }, { id: 'blue', name: 'Night', hex: 'b2', price: 60 }]
  };
  OD.DECOR.shirts.forEach(function (q) { OD.SPRITE_DATA.look.shirt.options.push({ id: q.id, name: q.name, ramp: q.ramp }); });
  OD.TEXT.hintPutHere = 'Put it here'; OD.TEXT.hintNoPut = 'Not here'; OD.TEXT.hintTakeBack = 'Take it back';
  OD.STAT_LIST = OD.STAT_LIST.concat(['decorPut', 'farmPhotos']);
})(window.OD);
