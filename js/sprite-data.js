/* Oasis Days — sprite sheets and animations (written by tools/sprites/make_sprites.js).
 * Each sheet: file, frame size (fw x fh), anchor (the feet / bottom point), and anims:
 * name -> { row, frames, fps }. Frames run left to right in their row. */
window.OD = window.OD || {};
OD.SPRITE_DATA = {
 "version": 1,
 "palette": [
  {
   "id": "e0",
   "hex": "#2e1a1c"
  },
  {
   "id": "e1",
   "hex": "#4a2a24"
  },
  {
   "id": "e2",
   "hex": "#6e3e2c"
  },
  {
   "id": "e3",
   "hex": "#925634"
  },
  {
   "id": "e4",
   "hex": "#b47244"
  },
  {
   "id": "e5",
   "hex": "#cf9260"
  },
  {
   "id": "e6",
   "hex": "#e6b484"
  },
  {
   "id": "e7",
   "hex": "#f4d2a6"
  },
  {
   "id": "e8",
   "hex": "#fdebcc"
  },
  {
   "id": "y0",
   "hex": "#a8742a"
  },
  {
   "id": "y1",
   "hex": "#dca63e"
  },
  {
   "id": "y2",
   "hex": "#f4d679"
  },
  {
   "id": "g0",
   "hex": "#1f3d34"
  },
  {
   "id": "g1",
   "hex": "#36703a"
  },
  {
   "id": "g2",
   "hex": "#63a845"
  },
  {
   "id": "g3",
   "hex": "#b4dc74"
  },
  {
   "id": "t0",
   "hex": "#163444"
  },
  {
   "id": "t1",
   "hex": "#22697a"
  },
  {
   "id": "t2",
   "hex": "#44a8ac"
  },
  {
   "id": "t3",
   "hex": "#9fdcd2"
  },
  {
   "id": "r0",
   "hex": "#451a26"
  },
  {
   "id": "r1",
   "hex": "#85292c"
  },
  {
   "id": "r2",
   "hex": "#c4463a"
  },
  {
   "id": "r3",
   "hex": "#ec8a5a"
  },
  {
   "id": "b0",
   "hex": "#1a1c34"
  },
  {
   "id": "b1",
   "hex": "#2e3a66"
  },
  {
   "id": "b2",
   "hex": "#566aa8"
  },
  {
   "id": "b3",
   "hex": "#93a6d6"
  },
  {
   "id": "k0",
   "hex": "#4f4a56"
  },
  {
   "id": "k1",
   "hex": "#8f8a96"
  },
  {
   "id": "k2",
   "hex": "#d8d4d2"
  },
  {
   "id": "w",
   "hex": "#fff5e4"
  }
 ],
 "look": {
  "skin": {
   "keys": [
    "e3",
    "e4",
    "e5",
    "e6"
   ],
   "def": 3,
   "options": [
    {
     "id": "skin0",
     "name": "Deep",
     "ramp": [
      "e0",
      "e1",
      "e2",
      "e3"
     ]
    },
    {
     "id": "skin1",
     "name": "Dark",
     "ramp": [
      "e1",
      "e2",
      "e3",
      "e4"
     ]
    },
    {
     "id": "skin2",
     "name": "Brown",
     "ramp": [
      "e2",
      "e3",
      "e4",
      "e5"
     ]
    },
    {
     "id": "skin3",
     "name": "Tan",
     "ramp": [
      "e3",
      "e4",
      "e5",
      "e6"
     ]
    },
    {
     "id": "skin4",
     "name": "Light tan",
     "ramp": [
      "e4",
      "e5",
      "e6",
      "e7"
     ]
    },
    {
     "id": "skin5",
     "name": "Light",
     "ramp": [
      "e5",
      "e6",
      "e7",
      "e8"
     ]
    }
   ]
  },
  "hair": {
   "keys": [
    "b0",
    "b1",
    "b2"
   ],
   "def": 0,
   "options": [
    {
     "id": "black",
     "name": "Black",
     "ramp": [
      "e0",
      "b0",
      "b1"
     ]
    },
    {
     "id": "darkbrown",
     "name": "Dark brown",
     "ramp": [
      "e0",
      "e1",
      "e2"
     ]
    },
    {
     "id": "brown",
     "name": "Brown",
     "ramp": [
      "e1",
      "e2",
      "e3"
     ]
    },
    {
     "id": "copper",
     "name": "Copper",
     "ramp": [
      "r0",
      "r1",
      "r3"
     ]
    },
    {
     "id": "grey",
     "name": "Grey",
     "ramp": [
      "k0",
      "k1",
      "k2"
     ]
    }
   ]
  },
  "shirt": {
   "keys": [
    "t0",
    "t1",
    "t2",
    "t3"
   ],
   "def": 0,
   "options": [
    {
     "id": "teal",
     "name": "Falaj teal",
     "ramp": [
      "t0",
      "t1",
      "t2",
      "t3"
     ]
    },
    {
     "id": "red",
     "name": "Sadu red",
     "ramp": [
      "r0",
      "r1",
      "r2",
      "r3"
     ]
    },
    {
     "id": "green",
     "name": "Palm green",
     "ramp": [
      "g0",
      "g1",
      "g2",
      "g3"
     ]
    },
    {
     "id": "blue",
     "name": "Night blue",
     "ramp": [
      "b0",
      "b1",
      "b2",
      "b3"
     ]
    },
    {
     "id": "sand",
     "name": "Sand",
     "ramp": [
      "e3",
      "e4",
      "e5",
      "e7"
     ]
    },
    {
     "id": "cream",
     "name": "Cream",
     "ramp": [
      "k0",
      "k1",
      "k2",
      "w"
     ]
    }
   ]
  },
  "hairStyle": {
   "options": [
    {
     "id": "short",
     "name": "Short"
    },
    {
     "id": "curly",
     "name": "Curly"
    },
    {
     "id": "long",
     "name": "Long"
    },
    {
     "id": "tied",
     "name": "Tied back"
    }
   ],
   "def": 0
  },
  "hat": {
   "def": true
  }
 },
 "blanket": {
  "keys": [
   "r0",
   "r1",
   "r2",
   "r3"
  ],
  "options": {
   "red": [
    "r0",
    "r1",
    "r2",
    "r3"
   ],
   "teal": [
    "t0",
    "t1",
    "t2",
    "t3"
   ],
   "green": [
    "g0",
    "g1",
    "g2",
    "g3"
   ],
   "blue": [
    "b0",
    "b1",
    "b2",
    "b3"
   ],
   "gold": [
    "e2",
    "y0",
    "y1",
    "y2"
   ],
   "grey": [
    "k0",
    "k1",
    "k2",
    "w"
   ],
   "plum": [
    "b0",
    "r0",
    "b1",
    "b2"
   ]
  }
 },
 "sheets": {
  "farmer_short_hat": {
   "file": "assets/sprites/farmer_short_hat.png",
   "fw": 48,
   "fh": 48,
   "w": 768,
   "h": 4320,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 6,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 6,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 6,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 6,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 8,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 8,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 8,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 8,
     "fps": 12
    },
    "wipe_down": {
     "row": 8,
     "frames": 4,
     "fps": 5
    },
    "wipe_up": {
     "row": 9,
     "frames": 4,
     "fps": 5
    },
    "wipe_right": {
     "row": 10,
     "frames": 4,
     "fps": 5
    },
    "wipe_left": {
     "row": 11,
     "frames": 4,
     "fps": 5
    },
    "hoe_down": {
     "row": 12,
     "frames": 5,
     "fps": 20
    },
    "hoe_up": {
     "row": 13,
     "frames": 5,
     "fps": 20
    },
    "hoe_right": {
     "row": 14,
     "frames": 5,
     "fps": 20
    },
    "hoe_left": {
     "row": 15,
     "frames": 5,
     "fps": 20
    },
    "water_down": {
     "row": 16,
     "frames": 5,
     "fps": 16
    },
    "water_up": {
     "row": 17,
     "frames": 5,
     "fps": 16
    },
    "water_right": {
     "row": 18,
     "frames": 5,
     "fps": 16
    },
    "water_left": {
     "row": 19,
     "frames": 5,
     "fps": 16
    },
    "plant_down": {
     "row": 20,
     "frames": 5,
     "fps": 18
    },
    "plant_up": {
     "row": 21,
     "frames": 5,
     "fps": 18
    },
    "plant_right": {
     "row": 22,
     "frames": 5,
     "fps": 18
    },
    "plant_left": {
     "row": 23,
     "frames": 5,
     "fps": 18
    },
    "harvest_down": {
     "row": 24,
     "frames": 5,
     "fps": 18
    },
    "harvest_up": {
     "row": 25,
     "frames": 5,
     "fps": 18
    },
    "harvest_right": {
     "row": 26,
     "frames": 5,
     "fps": 18
    },
    "harvest_left": {
     "row": 27,
     "frames": 5,
     "fps": 18
    },
    "carry_down": {
     "row": 28,
     "frames": 8,
     "fps": 12
    },
    "carry_up": {
     "row": 29,
     "frames": 8,
     "fps": 12
    },
    "carry_right": {
     "row": 30,
     "frames": 8,
     "fps": 12
    },
    "carry_left": {
     "row": 31,
     "frames": 8,
     "fps": 12
    },
    "ride_down": {
     "row": 32,
     "frames": 2,
     "fps": 4
    },
    "ride_up": {
     "row": 33,
     "frames": 2,
     "fps": 4
    },
    "ride_right": {
     "row": 34,
     "frames": 2,
     "fps": 4
    },
    "ride_left": {
     "row": 35,
     "frames": 2,
     "fps": 4
    },
    "happy_down": {
     "row": 36,
     "frames": 4,
     "fps": 8
    },
    "happy_up": {
     "row": 37,
     "frames": 4,
     "fps": 8
    },
    "happy_right": {
     "row": 38,
     "frames": 4,
     "fps": 8
    },
    "happy_left": {
     "row": 39,
     "frames": 4,
     "fps": 8
    },
    "tired_down": {
     "row": 40,
     "frames": 4,
     "fps": 3
    },
    "tired_up": {
     "row": 41,
     "frames": 4,
     "fps": 3
    },
    "tired_right": {
     "row": 42,
     "frames": 4,
     "fps": 3
    },
    "tired_left": {
     "row": 43,
     "frames": 4,
     "fps": 3
    },
    "sleep": {
     "row": 44,
     "frames": 2,
     "fps": 1.5
    }
   },
   "anchor": [
    24,
    46
   ],
   "kind": "farmer",
   "seat": [
    24,
    41
   ],
   "d": 2
  },
  "farmer_short": {
   "file": "assets/sprites/farmer_short.png",
   "fw": 48,
   "fh": 48,
   "w": 768,
   "h": 4320,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 6,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 6,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 6,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 6,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 8,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 8,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 8,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 8,
     "fps": 12
    },
    "wipe_down": {
     "row": 8,
     "frames": 4,
     "fps": 5
    },
    "wipe_up": {
     "row": 9,
     "frames": 4,
     "fps": 5
    },
    "wipe_right": {
     "row": 10,
     "frames": 4,
     "fps": 5
    },
    "wipe_left": {
     "row": 11,
     "frames": 4,
     "fps": 5
    },
    "hoe_down": {
     "row": 12,
     "frames": 5,
     "fps": 20
    },
    "hoe_up": {
     "row": 13,
     "frames": 5,
     "fps": 20
    },
    "hoe_right": {
     "row": 14,
     "frames": 5,
     "fps": 20
    },
    "hoe_left": {
     "row": 15,
     "frames": 5,
     "fps": 20
    },
    "water_down": {
     "row": 16,
     "frames": 5,
     "fps": 16
    },
    "water_up": {
     "row": 17,
     "frames": 5,
     "fps": 16
    },
    "water_right": {
     "row": 18,
     "frames": 5,
     "fps": 16
    },
    "water_left": {
     "row": 19,
     "frames": 5,
     "fps": 16
    },
    "plant_down": {
     "row": 20,
     "frames": 5,
     "fps": 18
    },
    "plant_up": {
     "row": 21,
     "frames": 5,
     "fps": 18
    },
    "plant_right": {
     "row": 22,
     "frames": 5,
     "fps": 18
    },
    "plant_left": {
     "row": 23,
     "frames": 5,
     "fps": 18
    },
    "harvest_down": {
     "row": 24,
     "frames": 5,
     "fps": 18
    },
    "harvest_up": {
     "row": 25,
     "frames": 5,
     "fps": 18
    },
    "harvest_right": {
     "row": 26,
     "frames": 5,
     "fps": 18
    },
    "harvest_left": {
     "row": 27,
     "frames": 5,
     "fps": 18
    },
    "carry_down": {
     "row": 28,
     "frames": 8,
     "fps": 12
    },
    "carry_up": {
     "row": 29,
     "frames": 8,
     "fps": 12
    },
    "carry_right": {
     "row": 30,
     "frames": 8,
     "fps": 12
    },
    "carry_left": {
     "row": 31,
     "frames": 8,
     "fps": 12
    },
    "ride_down": {
     "row": 32,
     "frames": 2,
     "fps": 4
    },
    "ride_up": {
     "row": 33,
     "frames": 2,
     "fps": 4
    },
    "ride_right": {
     "row": 34,
     "frames": 2,
     "fps": 4
    },
    "ride_left": {
     "row": 35,
     "frames": 2,
     "fps": 4
    },
    "happy_down": {
     "row": 36,
     "frames": 4,
     "fps": 8
    },
    "happy_up": {
     "row": 37,
     "frames": 4,
     "fps": 8
    },
    "happy_right": {
     "row": 38,
     "frames": 4,
     "fps": 8
    },
    "happy_left": {
     "row": 39,
     "frames": 4,
     "fps": 8
    },
    "tired_down": {
     "row": 40,
     "frames": 4,
     "fps": 3
    },
    "tired_up": {
     "row": 41,
     "frames": 4,
     "fps": 3
    },
    "tired_right": {
     "row": 42,
     "frames": 4,
     "fps": 3
    },
    "tired_left": {
     "row": 43,
     "frames": 4,
     "fps": 3
    },
    "sleep": {
     "row": 44,
     "frames": 2,
     "fps": 1.5
    }
   },
   "anchor": [
    24,
    46
   ],
   "kind": "farmer",
   "seat": [
    24,
    41
   ],
   "d": 2
  },
  "farmer_curly_hat": {
   "file": "assets/sprites/farmer_curly_hat.png",
   "fw": 48,
   "fh": 48,
   "w": 768,
   "h": 4320,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 6,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 6,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 6,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 6,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 8,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 8,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 8,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 8,
     "fps": 12
    },
    "wipe_down": {
     "row": 8,
     "frames": 4,
     "fps": 5
    },
    "wipe_up": {
     "row": 9,
     "frames": 4,
     "fps": 5
    },
    "wipe_right": {
     "row": 10,
     "frames": 4,
     "fps": 5
    },
    "wipe_left": {
     "row": 11,
     "frames": 4,
     "fps": 5
    },
    "hoe_down": {
     "row": 12,
     "frames": 5,
     "fps": 20
    },
    "hoe_up": {
     "row": 13,
     "frames": 5,
     "fps": 20
    },
    "hoe_right": {
     "row": 14,
     "frames": 5,
     "fps": 20
    },
    "hoe_left": {
     "row": 15,
     "frames": 5,
     "fps": 20
    },
    "water_down": {
     "row": 16,
     "frames": 5,
     "fps": 16
    },
    "water_up": {
     "row": 17,
     "frames": 5,
     "fps": 16
    },
    "water_right": {
     "row": 18,
     "frames": 5,
     "fps": 16
    },
    "water_left": {
     "row": 19,
     "frames": 5,
     "fps": 16
    },
    "plant_down": {
     "row": 20,
     "frames": 5,
     "fps": 18
    },
    "plant_up": {
     "row": 21,
     "frames": 5,
     "fps": 18
    },
    "plant_right": {
     "row": 22,
     "frames": 5,
     "fps": 18
    },
    "plant_left": {
     "row": 23,
     "frames": 5,
     "fps": 18
    },
    "harvest_down": {
     "row": 24,
     "frames": 5,
     "fps": 18
    },
    "harvest_up": {
     "row": 25,
     "frames": 5,
     "fps": 18
    },
    "harvest_right": {
     "row": 26,
     "frames": 5,
     "fps": 18
    },
    "harvest_left": {
     "row": 27,
     "frames": 5,
     "fps": 18
    },
    "carry_down": {
     "row": 28,
     "frames": 8,
     "fps": 12
    },
    "carry_up": {
     "row": 29,
     "frames": 8,
     "fps": 12
    },
    "carry_right": {
     "row": 30,
     "frames": 8,
     "fps": 12
    },
    "carry_left": {
     "row": 31,
     "frames": 8,
     "fps": 12
    },
    "ride_down": {
     "row": 32,
     "frames": 2,
     "fps": 4
    },
    "ride_up": {
     "row": 33,
     "frames": 2,
     "fps": 4
    },
    "ride_right": {
     "row": 34,
     "frames": 2,
     "fps": 4
    },
    "ride_left": {
     "row": 35,
     "frames": 2,
     "fps": 4
    },
    "happy_down": {
     "row": 36,
     "frames": 4,
     "fps": 8
    },
    "happy_up": {
     "row": 37,
     "frames": 4,
     "fps": 8
    },
    "happy_right": {
     "row": 38,
     "frames": 4,
     "fps": 8
    },
    "happy_left": {
     "row": 39,
     "frames": 4,
     "fps": 8
    },
    "tired_down": {
     "row": 40,
     "frames": 4,
     "fps": 3
    },
    "tired_up": {
     "row": 41,
     "frames": 4,
     "fps": 3
    },
    "tired_right": {
     "row": 42,
     "frames": 4,
     "fps": 3
    },
    "tired_left": {
     "row": 43,
     "frames": 4,
     "fps": 3
    },
    "sleep": {
     "row": 44,
     "frames": 2,
     "fps": 1.5
    }
   },
   "anchor": [
    24,
    46
   ],
   "kind": "farmer",
   "seat": [
    24,
    41
   ],
   "d": 2
  },
  "farmer_curly": {
   "file": "assets/sprites/farmer_curly.png",
   "fw": 48,
   "fh": 48,
   "w": 768,
   "h": 4320,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 6,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 6,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 6,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 6,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 8,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 8,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 8,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 8,
     "fps": 12
    },
    "wipe_down": {
     "row": 8,
     "frames": 4,
     "fps": 5
    },
    "wipe_up": {
     "row": 9,
     "frames": 4,
     "fps": 5
    },
    "wipe_right": {
     "row": 10,
     "frames": 4,
     "fps": 5
    },
    "wipe_left": {
     "row": 11,
     "frames": 4,
     "fps": 5
    },
    "hoe_down": {
     "row": 12,
     "frames": 5,
     "fps": 20
    },
    "hoe_up": {
     "row": 13,
     "frames": 5,
     "fps": 20
    },
    "hoe_right": {
     "row": 14,
     "frames": 5,
     "fps": 20
    },
    "hoe_left": {
     "row": 15,
     "frames": 5,
     "fps": 20
    },
    "water_down": {
     "row": 16,
     "frames": 5,
     "fps": 16
    },
    "water_up": {
     "row": 17,
     "frames": 5,
     "fps": 16
    },
    "water_right": {
     "row": 18,
     "frames": 5,
     "fps": 16
    },
    "water_left": {
     "row": 19,
     "frames": 5,
     "fps": 16
    },
    "plant_down": {
     "row": 20,
     "frames": 5,
     "fps": 18
    },
    "plant_up": {
     "row": 21,
     "frames": 5,
     "fps": 18
    },
    "plant_right": {
     "row": 22,
     "frames": 5,
     "fps": 18
    },
    "plant_left": {
     "row": 23,
     "frames": 5,
     "fps": 18
    },
    "harvest_down": {
     "row": 24,
     "frames": 5,
     "fps": 18
    },
    "harvest_up": {
     "row": 25,
     "frames": 5,
     "fps": 18
    },
    "harvest_right": {
     "row": 26,
     "frames": 5,
     "fps": 18
    },
    "harvest_left": {
     "row": 27,
     "frames": 5,
     "fps": 18
    },
    "carry_down": {
     "row": 28,
     "frames": 8,
     "fps": 12
    },
    "carry_up": {
     "row": 29,
     "frames": 8,
     "fps": 12
    },
    "carry_right": {
     "row": 30,
     "frames": 8,
     "fps": 12
    },
    "carry_left": {
     "row": 31,
     "frames": 8,
     "fps": 12
    },
    "ride_down": {
     "row": 32,
     "frames": 2,
     "fps": 4
    },
    "ride_up": {
     "row": 33,
     "frames": 2,
     "fps": 4
    },
    "ride_right": {
     "row": 34,
     "frames": 2,
     "fps": 4
    },
    "ride_left": {
     "row": 35,
     "frames": 2,
     "fps": 4
    },
    "happy_down": {
     "row": 36,
     "frames": 4,
     "fps": 8
    },
    "happy_up": {
     "row": 37,
     "frames": 4,
     "fps": 8
    },
    "happy_right": {
     "row": 38,
     "frames": 4,
     "fps": 8
    },
    "happy_left": {
     "row": 39,
     "frames": 4,
     "fps": 8
    },
    "tired_down": {
     "row": 40,
     "frames": 4,
     "fps": 3
    },
    "tired_up": {
     "row": 41,
     "frames": 4,
     "fps": 3
    },
    "tired_right": {
     "row": 42,
     "frames": 4,
     "fps": 3
    },
    "tired_left": {
     "row": 43,
     "frames": 4,
     "fps": 3
    },
    "sleep": {
     "row": 44,
     "frames": 2,
     "fps": 1.5
    }
   },
   "anchor": [
    24,
    46
   ],
   "kind": "farmer",
   "seat": [
    24,
    41
   ],
   "d": 2
  },
  "farmer_long_hat": {
   "file": "assets/sprites/farmer_long_hat.png",
   "fw": 48,
   "fh": 48,
   "w": 768,
   "h": 4320,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 6,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 6,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 6,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 6,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 8,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 8,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 8,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 8,
     "fps": 12
    },
    "wipe_down": {
     "row": 8,
     "frames": 4,
     "fps": 5
    },
    "wipe_up": {
     "row": 9,
     "frames": 4,
     "fps": 5
    },
    "wipe_right": {
     "row": 10,
     "frames": 4,
     "fps": 5
    },
    "wipe_left": {
     "row": 11,
     "frames": 4,
     "fps": 5
    },
    "hoe_down": {
     "row": 12,
     "frames": 5,
     "fps": 20
    },
    "hoe_up": {
     "row": 13,
     "frames": 5,
     "fps": 20
    },
    "hoe_right": {
     "row": 14,
     "frames": 5,
     "fps": 20
    },
    "hoe_left": {
     "row": 15,
     "frames": 5,
     "fps": 20
    },
    "water_down": {
     "row": 16,
     "frames": 5,
     "fps": 16
    },
    "water_up": {
     "row": 17,
     "frames": 5,
     "fps": 16
    },
    "water_right": {
     "row": 18,
     "frames": 5,
     "fps": 16
    },
    "water_left": {
     "row": 19,
     "frames": 5,
     "fps": 16
    },
    "plant_down": {
     "row": 20,
     "frames": 5,
     "fps": 18
    },
    "plant_up": {
     "row": 21,
     "frames": 5,
     "fps": 18
    },
    "plant_right": {
     "row": 22,
     "frames": 5,
     "fps": 18
    },
    "plant_left": {
     "row": 23,
     "frames": 5,
     "fps": 18
    },
    "harvest_down": {
     "row": 24,
     "frames": 5,
     "fps": 18
    },
    "harvest_up": {
     "row": 25,
     "frames": 5,
     "fps": 18
    },
    "harvest_right": {
     "row": 26,
     "frames": 5,
     "fps": 18
    },
    "harvest_left": {
     "row": 27,
     "frames": 5,
     "fps": 18
    },
    "carry_down": {
     "row": 28,
     "frames": 8,
     "fps": 12
    },
    "carry_up": {
     "row": 29,
     "frames": 8,
     "fps": 12
    },
    "carry_right": {
     "row": 30,
     "frames": 8,
     "fps": 12
    },
    "carry_left": {
     "row": 31,
     "frames": 8,
     "fps": 12
    },
    "ride_down": {
     "row": 32,
     "frames": 2,
     "fps": 4
    },
    "ride_up": {
     "row": 33,
     "frames": 2,
     "fps": 4
    },
    "ride_right": {
     "row": 34,
     "frames": 2,
     "fps": 4
    },
    "ride_left": {
     "row": 35,
     "frames": 2,
     "fps": 4
    },
    "happy_down": {
     "row": 36,
     "frames": 4,
     "fps": 8
    },
    "happy_up": {
     "row": 37,
     "frames": 4,
     "fps": 8
    },
    "happy_right": {
     "row": 38,
     "frames": 4,
     "fps": 8
    },
    "happy_left": {
     "row": 39,
     "frames": 4,
     "fps": 8
    },
    "tired_down": {
     "row": 40,
     "frames": 4,
     "fps": 3
    },
    "tired_up": {
     "row": 41,
     "frames": 4,
     "fps": 3
    },
    "tired_right": {
     "row": 42,
     "frames": 4,
     "fps": 3
    },
    "tired_left": {
     "row": 43,
     "frames": 4,
     "fps": 3
    },
    "sleep": {
     "row": 44,
     "frames": 2,
     "fps": 1.5
    }
   },
   "anchor": [
    24,
    46
   ],
   "kind": "farmer",
   "seat": [
    24,
    41
   ],
   "d": 2
  },
  "farmer_long": {
   "file": "assets/sprites/farmer_long.png",
   "fw": 48,
   "fh": 48,
   "w": 768,
   "h": 4320,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 6,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 6,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 6,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 6,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 8,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 8,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 8,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 8,
     "fps": 12
    },
    "wipe_down": {
     "row": 8,
     "frames": 4,
     "fps": 5
    },
    "wipe_up": {
     "row": 9,
     "frames": 4,
     "fps": 5
    },
    "wipe_right": {
     "row": 10,
     "frames": 4,
     "fps": 5
    },
    "wipe_left": {
     "row": 11,
     "frames": 4,
     "fps": 5
    },
    "hoe_down": {
     "row": 12,
     "frames": 5,
     "fps": 20
    },
    "hoe_up": {
     "row": 13,
     "frames": 5,
     "fps": 20
    },
    "hoe_right": {
     "row": 14,
     "frames": 5,
     "fps": 20
    },
    "hoe_left": {
     "row": 15,
     "frames": 5,
     "fps": 20
    },
    "water_down": {
     "row": 16,
     "frames": 5,
     "fps": 16
    },
    "water_up": {
     "row": 17,
     "frames": 5,
     "fps": 16
    },
    "water_right": {
     "row": 18,
     "frames": 5,
     "fps": 16
    },
    "water_left": {
     "row": 19,
     "frames": 5,
     "fps": 16
    },
    "plant_down": {
     "row": 20,
     "frames": 5,
     "fps": 18
    },
    "plant_up": {
     "row": 21,
     "frames": 5,
     "fps": 18
    },
    "plant_right": {
     "row": 22,
     "frames": 5,
     "fps": 18
    },
    "plant_left": {
     "row": 23,
     "frames": 5,
     "fps": 18
    },
    "harvest_down": {
     "row": 24,
     "frames": 5,
     "fps": 18
    },
    "harvest_up": {
     "row": 25,
     "frames": 5,
     "fps": 18
    },
    "harvest_right": {
     "row": 26,
     "frames": 5,
     "fps": 18
    },
    "harvest_left": {
     "row": 27,
     "frames": 5,
     "fps": 18
    },
    "carry_down": {
     "row": 28,
     "frames": 8,
     "fps": 12
    },
    "carry_up": {
     "row": 29,
     "frames": 8,
     "fps": 12
    },
    "carry_right": {
     "row": 30,
     "frames": 8,
     "fps": 12
    },
    "carry_left": {
     "row": 31,
     "frames": 8,
     "fps": 12
    },
    "ride_down": {
     "row": 32,
     "frames": 2,
     "fps": 4
    },
    "ride_up": {
     "row": 33,
     "frames": 2,
     "fps": 4
    },
    "ride_right": {
     "row": 34,
     "frames": 2,
     "fps": 4
    },
    "ride_left": {
     "row": 35,
     "frames": 2,
     "fps": 4
    },
    "happy_down": {
     "row": 36,
     "frames": 4,
     "fps": 8
    },
    "happy_up": {
     "row": 37,
     "frames": 4,
     "fps": 8
    },
    "happy_right": {
     "row": 38,
     "frames": 4,
     "fps": 8
    },
    "happy_left": {
     "row": 39,
     "frames": 4,
     "fps": 8
    },
    "tired_down": {
     "row": 40,
     "frames": 4,
     "fps": 3
    },
    "tired_up": {
     "row": 41,
     "frames": 4,
     "fps": 3
    },
    "tired_right": {
     "row": 42,
     "frames": 4,
     "fps": 3
    },
    "tired_left": {
     "row": 43,
     "frames": 4,
     "fps": 3
    },
    "sleep": {
     "row": 44,
     "frames": 2,
     "fps": 1.5
    }
   },
   "anchor": [
    24,
    46
   ],
   "kind": "farmer",
   "seat": [
    24,
    41
   ],
   "d": 2
  },
  "farmer_tied_hat": {
   "file": "assets/sprites/farmer_tied_hat.png",
   "fw": 48,
   "fh": 48,
   "w": 768,
   "h": 4320,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 6,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 6,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 6,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 6,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 8,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 8,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 8,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 8,
     "fps": 12
    },
    "wipe_down": {
     "row": 8,
     "frames": 4,
     "fps": 5
    },
    "wipe_up": {
     "row": 9,
     "frames": 4,
     "fps": 5
    },
    "wipe_right": {
     "row": 10,
     "frames": 4,
     "fps": 5
    },
    "wipe_left": {
     "row": 11,
     "frames": 4,
     "fps": 5
    },
    "hoe_down": {
     "row": 12,
     "frames": 5,
     "fps": 20
    },
    "hoe_up": {
     "row": 13,
     "frames": 5,
     "fps": 20
    },
    "hoe_right": {
     "row": 14,
     "frames": 5,
     "fps": 20
    },
    "hoe_left": {
     "row": 15,
     "frames": 5,
     "fps": 20
    },
    "water_down": {
     "row": 16,
     "frames": 5,
     "fps": 16
    },
    "water_up": {
     "row": 17,
     "frames": 5,
     "fps": 16
    },
    "water_right": {
     "row": 18,
     "frames": 5,
     "fps": 16
    },
    "water_left": {
     "row": 19,
     "frames": 5,
     "fps": 16
    },
    "plant_down": {
     "row": 20,
     "frames": 5,
     "fps": 18
    },
    "plant_up": {
     "row": 21,
     "frames": 5,
     "fps": 18
    },
    "plant_right": {
     "row": 22,
     "frames": 5,
     "fps": 18
    },
    "plant_left": {
     "row": 23,
     "frames": 5,
     "fps": 18
    },
    "harvest_down": {
     "row": 24,
     "frames": 5,
     "fps": 18
    },
    "harvest_up": {
     "row": 25,
     "frames": 5,
     "fps": 18
    },
    "harvest_right": {
     "row": 26,
     "frames": 5,
     "fps": 18
    },
    "harvest_left": {
     "row": 27,
     "frames": 5,
     "fps": 18
    },
    "carry_down": {
     "row": 28,
     "frames": 8,
     "fps": 12
    },
    "carry_up": {
     "row": 29,
     "frames": 8,
     "fps": 12
    },
    "carry_right": {
     "row": 30,
     "frames": 8,
     "fps": 12
    },
    "carry_left": {
     "row": 31,
     "frames": 8,
     "fps": 12
    },
    "ride_down": {
     "row": 32,
     "frames": 2,
     "fps": 4
    },
    "ride_up": {
     "row": 33,
     "frames": 2,
     "fps": 4
    },
    "ride_right": {
     "row": 34,
     "frames": 2,
     "fps": 4
    },
    "ride_left": {
     "row": 35,
     "frames": 2,
     "fps": 4
    },
    "happy_down": {
     "row": 36,
     "frames": 4,
     "fps": 8
    },
    "happy_up": {
     "row": 37,
     "frames": 4,
     "fps": 8
    },
    "happy_right": {
     "row": 38,
     "frames": 4,
     "fps": 8
    },
    "happy_left": {
     "row": 39,
     "frames": 4,
     "fps": 8
    },
    "tired_down": {
     "row": 40,
     "frames": 4,
     "fps": 3
    },
    "tired_up": {
     "row": 41,
     "frames": 4,
     "fps": 3
    },
    "tired_right": {
     "row": 42,
     "frames": 4,
     "fps": 3
    },
    "tired_left": {
     "row": 43,
     "frames": 4,
     "fps": 3
    },
    "sleep": {
     "row": 44,
     "frames": 2,
     "fps": 1.5
    }
   },
   "anchor": [
    24,
    46
   ],
   "kind": "farmer",
   "seat": [
    24,
    41
   ],
   "d": 2
  },
  "farmer_tied": {
   "file": "assets/sprites/farmer_tied.png",
   "fw": 48,
   "fh": 48,
   "w": 768,
   "h": 4320,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 6,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 6,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 6,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 6,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 8,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 8,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 8,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 8,
     "fps": 12
    },
    "wipe_down": {
     "row": 8,
     "frames": 4,
     "fps": 5
    },
    "wipe_up": {
     "row": 9,
     "frames": 4,
     "fps": 5
    },
    "wipe_right": {
     "row": 10,
     "frames": 4,
     "fps": 5
    },
    "wipe_left": {
     "row": 11,
     "frames": 4,
     "fps": 5
    },
    "hoe_down": {
     "row": 12,
     "frames": 5,
     "fps": 20
    },
    "hoe_up": {
     "row": 13,
     "frames": 5,
     "fps": 20
    },
    "hoe_right": {
     "row": 14,
     "frames": 5,
     "fps": 20
    },
    "hoe_left": {
     "row": 15,
     "frames": 5,
     "fps": 20
    },
    "water_down": {
     "row": 16,
     "frames": 5,
     "fps": 16
    },
    "water_up": {
     "row": 17,
     "frames": 5,
     "fps": 16
    },
    "water_right": {
     "row": 18,
     "frames": 5,
     "fps": 16
    },
    "water_left": {
     "row": 19,
     "frames": 5,
     "fps": 16
    },
    "plant_down": {
     "row": 20,
     "frames": 5,
     "fps": 18
    },
    "plant_up": {
     "row": 21,
     "frames": 5,
     "fps": 18
    },
    "plant_right": {
     "row": 22,
     "frames": 5,
     "fps": 18
    },
    "plant_left": {
     "row": 23,
     "frames": 5,
     "fps": 18
    },
    "harvest_down": {
     "row": 24,
     "frames": 5,
     "fps": 18
    },
    "harvest_up": {
     "row": 25,
     "frames": 5,
     "fps": 18
    },
    "harvest_right": {
     "row": 26,
     "frames": 5,
     "fps": 18
    },
    "harvest_left": {
     "row": 27,
     "frames": 5,
     "fps": 18
    },
    "carry_down": {
     "row": 28,
     "frames": 8,
     "fps": 12
    },
    "carry_up": {
     "row": 29,
     "frames": 8,
     "fps": 12
    },
    "carry_right": {
     "row": 30,
     "frames": 8,
     "fps": 12
    },
    "carry_left": {
     "row": 31,
     "frames": 8,
     "fps": 12
    },
    "ride_down": {
     "row": 32,
     "frames": 2,
     "fps": 4
    },
    "ride_up": {
     "row": 33,
     "frames": 2,
     "fps": 4
    },
    "ride_right": {
     "row": 34,
     "frames": 2,
     "fps": 4
    },
    "ride_left": {
     "row": 35,
     "frames": 2,
     "fps": 4
    },
    "happy_down": {
     "row": 36,
     "frames": 4,
     "fps": 8
    },
    "happy_up": {
     "row": 37,
     "frames": 4,
     "fps": 8
    },
    "happy_right": {
     "row": 38,
     "frames": 4,
     "fps": 8
    },
    "happy_left": {
     "row": 39,
     "frames": 4,
     "fps": 8
    },
    "tired_down": {
     "row": 40,
     "frames": 4,
     "fps": 3
    },
    "tired_up": {
     "row": 41,
     "frames": 4,
     "fps": 3
    },
    "tired_right": {
     "row": 42,
     "frames": 4,
     "fps": 3
    },
    "tired_left": {
     "row": 43,
     "frames": 4,
     "fps": 3
    },
    "sleep": {
     "row": 44,
     "frames": 2,
     "fps": 1.5
    }
   },
   "anchor": [
    24,
    46
   ],
   "kind": "farmer",
   "seat": [
    24,
    41
   ],
   "d": 2
  },
  "villager_saeed": {
   "file": "assets/sprites/villager_saeed.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_hessa": {
   "file": "assets/sprites/villager_hessa.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_rashid": {
   "file": "assets/sprites/villager_rashid.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_khalfan": {
   "file": "assets/sprites/villager_khalfan.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_obaid": {
   "file": "assets/sprites/villager_obaid.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_juma": {
   "file": "assets/sprites/villager_juma.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_moza": {
   "file": "assets/sprites/villager_moza.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_ummkhalid": {
   "file": "assets/sprites/villager_ummkhalid.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_khalid": {
   "file": "assets/sprites/villager_khalid.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_merchant": {
   "file": "assets/sprites/villager_merchant.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_storyteller": {
   "file": "assets/sprites/villager_storyteller.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_ummsuhail": {
   "file": "assets/sprites/villager_ummsuhail.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_bukhalid": {
   "file": "assets/sprites/villager_bukhalid.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_busaif": {
   "file": "assets/sprites/villager_busaif.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_crewA": {
   "file": "assets/sprites/villager_crewA.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_crewB": {
   "file": "assets/sprites/villager_crewB.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_kid1": {
   "file": "assets/sprites/villager_kid1.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_kid2": {
   "file": "assets/sprites/villager_kid2.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_rose": {
   "file": "assets/sprites/villager_rose.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_sam": {
   "file": "assets/sprites/villager_sam.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_lily": {
   "file": "assets/sprites/villager_lily.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "villager_wren": {
   "file": "assets/sprites/villager_wren.png",
   "fw": 32,
   "fh": 32,
   "w": 384,
   "h": 1408,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 5
    },
    "idle_up": {
     "row": 1,
     "frames": 4,
     "fps": 5
    },
    "idle_right": {
     "row": 2,
     "frames": 4,
     "fps": 5
    },
    "idle_left": {
     "row": 3,
     "frames": 4,
     "fps": 5
    },
    "walk_down": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "walk_up": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "walk_right": {
     "row": 6,
     "frames": 6,
     "fps": 12
    },
    "walk_left": {
     "row": 7,
     "frames": 6,
     "fps": 12
    },
    "talk_down": {
     "row": 8,
     "frames": 4,
     "fps": 6
    },
    "sit_down": {
     "row": 9,
     "frames": 2,
     "fps": 1.5
    },
    "hoe_down": {
     "row": 10,
     "frames": 4,
     "fps": 20
    },
    "hoe_up": {
     "row": 11,
     "frames": 4,
     "fps": 20
    },
    "hoe_right": {
     "row": 12,
     "frames": 4,
     "fps": 20
    },
    "hoe_left": {
     "row": 13,
     "frames": 4,
     "fps": 20
    },
    "water_down": {
     "row": 14,
     "frames": 4,
     "fps": 16
    },
    "water_up": {
     "row": 15,
     "frames": 4,
     "fps": 16
    },
    "water_right": {
     "row": 16,
     "frames": 4,
     "fps": 16
    },
    "water_left": {
     "row": 17,
     "frames": 4,
     "fps": 16
    },
    "reach_down": {
     "row": 18,
     "frames": 4,
     "fps": 6
    },
    "reach_up": {
     "row": 19,
     "frames": 4,
     "fps": 6
    },
    "reach_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "reach_left": {
     "row": 21,
     "frames": 4,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "villager",
   "d": 2
  },
  "camel": {
   "file": "assets/sprites/camel.png",
   "fw": 48,
   "fh": 48,
   "w": 288,
   "h": 1440,
   "anims": {
    "idle_down": {
     "row": 0,
     "frames": 4,
     "fps": 3
    },
    "walk_down": {
     "row": 1,
     "frames": 6,
     "fps": 9
    },
    "bags_idle_down": {
     "row": 2,
     "frames": 4,
     "fps": 3
    },
    "bags_walk_down": {
     "row": 3,
     "frames": 6,
     "fps": 9
    },
    "ridden_down": {
     "row": 4,
     "frames": 6,
     "fps": 9
    },
    "idle_up": {
     "row": 5,
     "frames": 4,
     "fps": 3
    },
    "walk_up": {
     "row": 6,
     "frames": 6,
     "fps": 9
    },
    "bags_idle_up": {
     "row": 7,
     "frames": 4,
     "fps": 3
    },
    "bags_walk_up": {
     "row": 8,
     "frames": 6,
     "fps": 9
    },
    "ridden_up": {
     "row": 9,
     "frames": 6,
     "fps": 9
    },
    "idle_right": {
     "row": 10,
     "frames": 4,
     "fps": 3
    },
    "walk_right": {
     "row": 11,
     "frames": 6,
     "fps": 9
    },
    "bags_idle_right": {
     "row": 12,
     "frames": 4,
     "fps": 3
    },
    "bags_walk_right": {
     "row": 13,
     "frames": 6,
     "fps": 9
    },
    "ridden_right": {
     "row": 14,
     "frames": 6,
     "fps": 9
    },
    "idle_left": {
     "row": 15,
     "frames": 4,
     "fps": 3
    },
    "walk_left": {
     "row": 16,
     "frames": 6,
     "fps": 9
    },
    "bags_idle_left": {
     "row": 17,
     "frames": 4,
     "fps": 3
    },
    "bags_walk_left": {
     "row": 18,
     "frames": 6,
     "fps": 9
    },
    "ridden_left": {
     "row": 19,
     "frames": 6,
     "fps": 9
    },
    "sitdown_right": {
     "row": 20,
     "frames": 4,
     "fps": 6
    },
    "standup_right": {
     "row": 21,
     "frames": 4,
     "fps": 6
    },
    "sit_right": {
     "row": 22,
     "frames": 2,
     "fps": 2
    },
    "eat_right": {
     "row": 23,
     "frames": 4,
     "fps": 4
    },
    "hop_right": {
     "row": 24,
     "frames": 4,
     "fps": 8
    },
    "sitdown_left": {
     "row": 25,
     "frames": 4,
     "fps": 6
    },
    "standup_left": {
     "row": 26,
     "frames": 4,
     "fps": 6
    },
    "sit_left": {
     "row": 27,
     "frames": 2,
     "fps": 2
    },
    "eat_left": {
     "row": 28,
     "frames": 4,
     "fps": 4
    },
    "hop_left": {
     "row": 29,
     "frames": 4,
     "fps": 8
    }
   },
   "anchor": [
    24,
    46
   ],
   "kind": "camel",
   "seat": {
    "right": [
     22,
     23
    ],
    "left": [
     26,
     23
    ],
    "down": [
     24,
     19
    ],
    "up": [
     24,
     24
    ]
   }
  },
  "crops": {
   "file": "assets/sprites/crops.png",
   "fw": 16,
   "fh": 16,
   "w": 64,
   "h": 768,
   "anims": {
    "mint": {
     "row": 0,
     "frames": 4,
     "fps": 1
    },
    "tomato": {
     "row": 1,
     "frames": 4,
     "fps": 1
    },
    "watermelon": {
     "row": 2,
     "frames": 4,
     "fps": 1
    },
    "dates": {
     "row": 3,
     "frames": 4,
     "fps": 1
    },
    "okra": {
     "row": 4,
     "frames": 4,
     "fps": 1
    },
    "alfalfa": {
     "row": 5,
     "frames": 4,
     "fps": 1
    },
    "cucumber": {
     "row": 6,
     "frames": 4,
     "fps": 1
    },
    "carrot": {
     "row": 7,
     "frames": 4,
     "fps": 1
    },
    "onion": {
     "row": 8,
     "frames": 4,
     "fps": 1
    },
    "lettuce": {
     "row": 9,
     "frames": 4,
     "fps": 1
    },
    "strawberry": {
     "row": 10,
     "frames": 4,
     "fps": 1
    },
    "melon": {
     "row": 11,
     "frames": 4,
     "fps": 1
    },
    "zucchini": {
     "row": 12,
     "frames": 4,
     "fps": 1
    },
    "pumpkin": {
     "row": 13,
     "frames": 4,
     "fps": 1
    },
    "sweetPotato": {
     "row": 14,
     "frames": 4,
     "fps": 1
    },
    "eggplant": {
     "row": 15,
     "frames": 4,
     "fps": 1
    },
    "pepper": {
     "row": 16,
     "frames": 4,
     "fps": 1
    },
    "mango": {
     "row": 17,
     "frames": 4,
     "fps": 1
    },
    "fig": {
     "row": 18,
     "frames": 4,
     "fps": 1
    },
    "pomegranate": {
     "row": 19,
     "frames": 4,
     "fps": 1
    },
    "cabbage": {
     "row": 20,
     "frames": 4,
     "fps": 1
    },
    "cauliflower": {
     "row": 21,
     "frames": 4,
     "fps": 1
    },
    "broccoli": {
     "row": 22,
     "frames": 4,
     "fps": 1
    },
    "radish": {
     "row": 23,
     "frames": 4,
     "fps": 1
    },
    "beetroot": {
     "row": 24,
     "frames": 4,
     "fps": 1
    },
    "spinach": {
     "row": 25,
     "frames": 4,
     "fps": 1
    },
    "coriander": {
     "row": 26,
     "frames": 4,
     "fps": 1
    },
    "parsley": {
     "row": 27,
     "frames": 4,
     "fps": 1
    },
    "garlic": {
     "row": 28,
     "frames": 4,
     "fps": 1
    },
    "peas": {
     "row": 29,
     "frames": 4,
     "fps": 1
    },
    "cantaloupe": {
     "row": 30,
     "frames": 4,
     "fps": 1
    },
    "bellPepper": {
     "row": 31,
     "frames": 4,
     "fps": 1
    },
    "chili": {
     "row": 32,
     "frames": 4,
     "fps": 1
    },
    "sweetCorn": {
     "row": 33,
     "frames": 4,
     "fps": 1
    },
    "sunflower": {
     "row": 34,
     "frames": 4,
     "fps": 1
    },
    "beans": {
     "row": 35,
     "frames": 4,
     "fps": 1
    },
    "bottleGourd": {
     "row": 36,
     "frames": 4,
     "fps": 1
    },
    "luffa": {
     "row": 37,
     "frames": 4,
     "fps": 1
    },
    "sorghum": {
     "row": 38,
     "frames": 4,
     "fps": 1
    },
    "potato": {
     "row": 39,
     "frames": 4,
     "fps": 1
    },
    "chard": {
     "row": 40,
     "frames": 4,
     "fps": 1
    },
    "squash": {
     "row": 41,
     "frames": 4,
     "fps": 1
    },
    "greenBeans": {
     "row": 42,
     "frames": 4,
     "fps": 1
    },
    "lemon": {
     "row": 43,
     "frames": 4,
     "fps": 1
    },
    "lime": {
     "row": 44,
     "frames": 4,
     "fps": 1
    },
    "guava": {
     "row": 45,
     "frames": 4,
     "fps": 1
    },
    "banana": {
     "row": 46,
     "frames": 4,
     "fps": 1
    },
    "papaya": {
     "row": 47,
     "frames": 4,
     "fps": 1
    }
   },
   "anchor": [
    0,
    0
   ],
   "kind": "crops",
   "order": [
    "mint",
    "tomato",
    "watermelon",
    "dates",
    "okra",
    "alfalfa",
    "cucumber",
    "carrot",
    "onion",
    "lettuce",
    "strawberry",
    "melon",
    "zucchini",
    "pumpkin",
    "sweetPotato",
    "eggplant",
    "pepper",
    "mango",
    "fig",
    "pomegranate",
    "cabbage",
    "cauliflower",
    "broccoli",
    "radish",
    "beetroot",
    "spinach",
    "coriander",
    "parsley",
    "garlic",
    "peas",
    "cantaloupe",
    "bellPepper",
    "chili",
    "sweetCorn",
    "sunflower",
    "beans",
    "bottleGourd",
    "luffa",
    "sorghum",
    "potato",
    "chard",
    "squash",
    "greenBeans",
    "lemon",
    "lime",
    "guava",
    "banana",
    "papaya"
   ]
  },
  "trees": {
   "file": "assets/sprites/trees.png",
   "fw": 32,
   "fh": 32,
   "w": 96,
   "h": 288,
   "anims": {
    "dates": {
     "row": 0,
     "frames": 3,
     "fps": 1
    },
    "mango": {
     "row": 1,
     "frames": 3,
     "fps": 1
    },
    "fig": {
     "row": 2,
     "frames": 3,
     "fps": 1
    },
    "pomegranate": {
     "row": 3,
     "frames": 3,
     "fps": 1
    },
    "lemon": {
     "row": 4,
     "frames": 3,
     "fps": 1
    },
    "lime": {
     "row": 5,
     "frames": 3,
     "fps": 1
    },
    "guava": {
     "row": 6,
     "frames": 3,
     "fps": 1
    },
    "banana": {
     "row": 7,
     "frames": 3,
     "fps": 1
    },
    "papaya": {
     "row": 8,
     "frames": 3,
     "fps": 1
    }
   },
   "anchor": [
    8,
    16
   ],
   "kind": "trees",
   "order": [
    "dates",
    "mango",
    "fig",
    "pomegranate",
    "lemon",
    "lime",
    "guava",
    "banana",
    "papaya"
   ],
   "cols": [
    "grown",
    "fruit",
    "flower"
   ]
  },
  "cropicons": {
   "file": "assets/sprites/cropicons.png",
   "fw": 16,
   "fh": 16,
   "w": 32,
   "h": 768,
   "anims": {
    "mint": {
     "row": 0,
     "frames": 2,
     "fps": 1
    },
    "tomato": {
     "row": 1,
     "frames": 2,
     "fps": 1
    },
    "watermelon": {
     "row": 2,
     "frames": 2,
     "fps": 1
    },
    "dates": {
     "row": 3,
     "frames": 2,
     "fps": 1
    },
    "okra": {
     "row": 4,
     "frames": 2,
     "fps": 1
    },
    "alfalfa": {
     "row": 5,
     "frames": 2,
     "fps": 1
    },
    "cucumber": {
     "row": 6,
     "frames": 2,
     "fps": 1
    },
    "carrot": {
     "row": 7,
     "frames": 2,
     "fps": 1
    },
    "onion": {
     "row": 8,
     "frames": 2,
     "fps": 1
    },
    "lettuce": {
     "row": 9,
     "frames": 2,
     "fps": 1
    },
    "strawberry": {
     "row": 10,
     "frames": 2,
     "fps": 1
    },
    "melon": {
     "row": 11,
     "frames": 2,
     "fps": 1
    },
    "zucchini": {
     "row": 12,
     "frames": 2,
     "fps": 1
    },
    "pumpkin": {
     "row": 13,
     "frames": 2,
     "fps": 1
    },
    "sweetPotato": {
     "row": 14,
     "frames": 2,
     "fps": 1
    },
    "eggplant": {
     "row": 15,
     "frames": 2,
     "fps": 1
    },
    "pepper": {
     "row": 16,
     "frames": 2,
     "fps": 1
    },
    "mango": {
     "row": 17,
     "frames": 2,
     "fps": 1
    },
    "fig": {
     "row": 18,
     "frames": 2,
     "fps": 1
    },
    "pomegranate": {
     "row": 19,
     "frames": 2,
     "fps": 1
    },
    "cabbage": {
     "row": 20,
     "frames": 2,
     "fps": 1
    },
    "cauliflower": {
     "row": 21,
     "frames": 2,
     "fps": 1
    },
    "broccoli": {
     "row": 22,
     "frames": 2,
     "fps": 1
    },
    "radish": {
     "row": 23,
     "frames": 2,
     "fps": 1
    },
    "beetroot": {
     "row": 24,
     "frames": 2,
     "fps": 1
    },
    "spinach": {
     "row": 25,
     "frames": 2,
     "fps": 1
    },
    "coriander": {
     "row": 26,
     "frames": 2,
     "fps": 1
    },
    "parsley": {
     "row": 27,
     "frames": 2,
     "fps": 1
    },
    "garlic": {
     "row": 28,
     "frames": 2,
     "fps": 1
    },
    "peas": {
     "row": 29,
     "frames": 2,
     "fps": 1
    },
    "cantaloupe": {
     "row": 30,
     "frames": 2,
     "fps": 1
    },
    "bellPepper": {
     "row": 31,
     "frames": 2,
     "fps": 1
    },
    "chili": {
     "row": 32,
     "frames": 2,
     "fps": 1
    },
    "sweetCorn": {
     "row": 33,
     "frames": 2,
     "fps": 1
    },
    "sunflower": {
     "row": 34,
     "frames": 2,
     "fps": 1
    },
    "beans": {
     "row": 35,
     "frames": 2,
     "fps": 1
    },
    "bottleGourd": {
     "row": 36,
     "frames": 2,
     "fps": 1
    },
    "luffa": {
     "row": 37,
     "frames": 2,
     "fps": 1
    },
    "sorghum": {
     "row": 38,
     "frames": 2,
     "fps": 1
    },
    "potato": {
     "row": 39,
     "frames": 2,
     "fps": 1
    },
    "chard": {
     "row": 40,
     "frames": 2,
     "fps": 1
    },
    "squash": {
     "row": 41,
     "frames": 2,
     "fps": 1
    },
    "greenBeans": {
     "row": 42,
     "frames": 2,
     "fps": 1
    },
    "lemon": {
     "row": 43,
     "frames": 2,
     "fps": 1
    },
    "lime": {
     "row": 44,
     "frames": 2,
     "fps": 1
    },
    "guava": {
     "row": 45,
     "frames": 2,
     "fps": 1
    },
    "banana": {
     "row": 46,
     "frames": 2,
     "fps": 1
    },
    "papaya": {
     "row": 47,
     "frames": 2,
     "fps": 1
    }
   },
   "anchor": [
    0,
    0
   ],
   "kind": "icons",
   "order": [
    "mint",
    "tomato",
    "watermelon",
    "dates",
    "okra",
    "alfalfa",
    "cucumber",
    "carrot",
    "onion",
    "lettuce",
    "strawberry",
    "melon",
    "zucchini",
    "pumpkin",
    "sweetPotato",
    "eggplant",
    "pepper",
    "mango",
    "fig",
    "pomegranate",
    "cabbage",
    "cauliflower",
    "broccoli",
    "radish",
    "beetroot",
    "spinach",
    "coriander",
    "parsley",
    "garlic",
    "peas",
    "cantaloupe",
    "bellPepper",
    "chili",
    "sweetCorn",
    "sunflower",
    "beans",
    "bottleGourd",
    "luffa",
    "sorghum",
    "potato",
    "chard",
    "squash",
    "greenBeans",
    "lemon",
    "lime",
    "guava",
    "banana",
    "papaya"
   ],
   "cols": [
    "packet",
    "harvest"
   ]
  },
  "portraits": {
   "file": "assets/sprites/portraits.png",
   "fw": 64,
   "fh": 64,
   "w": 1472,
   "h": 64,
   "anims": {
    "faces": {
     "row": 0,
     "frames": 23,
     "fps": 8
    }
   },
   "kind": "portraits",
   "order": [
    "saeed",
    "hessa",
    "rashid",
    "khalfan",
    "obaid",
    "juma",
    "moza",
    "ummkhalid",
    "khalid",
    "merchant",
    "storyteller",
    "ummsuhail",
    "bukhalid",
    "busaif",
    "crewA",
    "crewB",
    "kid1",
    "kid2",
    "rose",
    "sam",
    "lily",
    "wren",
    "camel"
   ]
  },
  "portraits_farmer": {
   "file": "assets/sprites/portraits_farmer.png",
   "fw": 64,
   "fh": 64,
   "w": 512,
   "h": 64,
   "anims": {
    "faces": {
     "row": 0,
     "frames": 8,
     "fps": 8
    }
   },
   "kind": "portraits",
   "order": [
    "short_hat",
    "short",
    "curly_hat",
    "curly",
    "long_hat",
    "long",
    "tied_hat",
    "tied"
   ]
  },
  "sheep": {
   "file": "assets/sprites/sheep.png",
   "fw": 32,
   "fh": 32,
   "w": 128,
   "h": 320,
   "anims": {
    "idle_right": {
     "row": 0,
     "frames": 2,
     "fps": 2
    },
    "walk_right": {
     "row": 1,
     "frames": 4,
     "fps": 6
    },
    "eat_right": {
     "row": 2,
     "frames": 2,
     "fps": 3
    },
    "sleep_right": {
     "row": 3,
     "frames": 2,
     "fps": 1
    },
    "happy_right": {
     "row": 4,
     "frames": 2,
     "fps": 6
    },
    "idle_left": {
     "row": 5,
     "frames": 2,
     "fps": 2
    },
    "walk_left": {
     "row": 6,
     "frames": 4,
     "fps": 6
    },
    "eat_left": {
     "row": 7,
     "frames": 2,
     "fps": 3
    },
    "sleep_left": {
     "row": 8,
     "frames": 2,
     "fps": 1
    },
    "happy_left": {
     "row": 9,
     "frames": 2,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "animal"
  },
  "cow": {
   "file": "assets/sprites/cow.png",
   "fw": 48,
   "fh": 32,
   "w": 192,
   "h": 320,
   "anims": {
    "idle_right": {
     "row": 0,
     "frames": 2,
     "fps": 2
    },
    "walk_right": {
     "row": 1,
     "frames": 4,
     "fps": 6
    },
    "eat_right": {
     "row": 2,
     "frames": 2,
     "fps": 3
    },
    "sleep_right": {
     "row": 3,
     "frames": 2,
     "fps": 1
    },
    "happy_right": {
     "row": 4,
     "frames": 2,
     "fps": 6
    },
    "idle_left": {
     "row": 5,
     "frames": 2,
     "fps": 2
    },
    "walk_left": {
     "row": 6,
     "frames": 4,
     "fps": 6
    },
    "eat_left": {
     "row": 7,
     "frames": 2,
     "fps": 3
    },
    "sleep_left": {
     "row": 8,
     "frames": 2,
     "fps": 1
    },
    "happy_left": {
     "row": 9,
     "frames": 2,
     "fps": 6
    }
   },
   "anchor": [
    24,
    30
   ],
   "kind": "animal"
  },
  "bull": {
   "file": "assets/sprites/bull.png",
   "fw": 48,
   "fh": 32,
   "w": 192,
   "h": 320,
   "anims": {
    "idle_right": {
     "row": 0,
     "frames": 2,
     "fps": 2
    },
    "walk_right": {
     "row": 1,
     "frames": 4,
     "fps": 6
    },
    "eat_right": {
     "row": 2,
     "frames": 2,
     "fps": 3
    },
    "sleep_right": {
     "row": 3,
     "frames": 2,
     "fps": 1
    },
    "happy_right": {
     "row": 4,
     "frames": 2,
     "fps": 6
    },
    "idle_left": {
     "row": 5,
     "frames": 2,
     "fps": 2
    },
    "walk_left": {
     "row": 6,
     "frames": 4,
     "fps": 6
    },
    "eat_left": {
     "row": 7,
     "frames": 2,
     "fps": 3
    },
    "sleep_left": {
     "row": 8,
     "frames": 2,
     "fps": 1
    },
    "happy_left": {
     "row": 9,
     "frames": 2,
     "fps": 6
    }
   },
   "anchor": [
    24,
    30
   ],
   "kind": "animal"
  },
  "firepit": {
   "file": "assets/sprites/firepit.png",
   "fw": 32,
   "fh": 32,
   "w": 128,
   "h": 128,
   "anims": {
    "pit": {
     "row": 0,
     "frames": 1,
     "fps": 1
    },
    "wood": {
     "row": 1,
     "frames": 1,
     "fps": 1
    },
    "fire": {
     "row": 2,
     "frames": 4,
     "fps": 9
    },
    "embers": {
     "row": 3,
     "frames": 2,
     "fps": 2
    }
   },
   "anchor": [
    16,
    24
   ],
   "kind": "object"
  },
  "barn": {
   "file": "assets/sprites/barn.png",
   "fw": 64,
   "fh": 48,
   "w": 64,
   "h": 96,
   "anims": {
    "barn": {
     "row": 0,
     "frames": 1,
     "fps": 1
    },
    "site": {
     "row": 1,
     "frames": 1,
     "fps": 1
    }
   },
   "anchor": [
    0,
    0
   ],
   "kind": "object"
  },
  "ranch": {
   "file": "assets/sprites/ranch.png",
   "fw": 16,
   "fh": 16,
   "w": 272,
   "h": 16,
   "anims": {
    "tiles": {
     "row": 0,
     "frames": 17,
     "fps": 1
    }
   },
   "anchor": [
    0,
    0
   ],
   "kind": "tiles",
   "order": [
    "fence_h",
    "fence_v",
    "post",
    "gate",
    "feed_empty",
    "feed_full",
    "water_empty",
    "water_full",
    "frond",
    "firewood",
    "wool",
    "milk",
    "laban",
    "cheese",
    "hay",
    "cloth",
    "scarekit"
   ]
  },
  "lamb": {
   "file": "assets/sprites/lamb.png",
   "fw": 32,
   "fh": 32,
   "w": 128,
   "h": 320,
   "anims": {
    "idle_right": {
     "row": 0,
     "frames": 2,
     "fps": 2
    },
    "walk_right": {
     "row": 1,
     "frames": 4,
     "fps": 6
    },
    "eat_right": {
     "row": 2,
     "frames": 2,
     "fps": 3
    },
    "sleep_right": {
     "row": 3,
     "frames": 2,
     "fps": 1
    },
    "happy_right": {
     "row": 4,
     "frames": 2,
     "fps": 6
    },
    "idle_left": {
     "row": 5,
     "frames": 2,
     "fps": 2
    },
    "walk_left": {
     "row": 6,
     "frames": 4,
     "fps": 6
    },
    "eat_left": {
     "row": 7,
     "frames": 2,
     "fps": 3
    },
    "sleep_left": {
     "row": 8,
     "frames": 2,
     "fps": 1
    },
    "happy_left": {
     "row": 9,
     "frames": 2,
     "fps": 6
    }
   },
   "anchor": [
    16,
    30
   ],
   "kind": "animal"
  },
  "birds": {
   "file": "assets/sprites/birds.png",
   "fw": 24,
   "fh": 24,
   "w": 144,
   "h": 720,
   "anims": {
    "sparrow_hop_right": {
     "row": 0,
     "frames": 2,
     "fps": 4
    },
    "sparrow_hop_left": {
     "row": 1,
     "frames": 2,
     "fps": 4
    },
    "sparrow_peck_right": {
     "row": 2,
     "frames": 2,
     "fps": 4
    },
    "sparrow_peck_left": {
     "row": 3,
     "frames": 2,
     "fps": 4
    },
    "sparrow_fly_right": {
     "row": 4,
     "frames": 6,
     "fps": 12
    },
    "sparrow_fly_left": {
     "row": 5,
     "frames": 6,
     "fps": 12
    },
    "dove_hop_right": {
     "row": 6,
     "frames": 2,
     "fps": 4
    },
    "dove_hop_left": {
     "row": 7,
     "frames": 2,
     "fps": 4
    },
    "dove_peck_right": {
     "row": 8,
     "frames": 2,
     "fps": 4
    },
    "dove_peck_left": {
     "row": 9,
     "frames": 2,
     "fps": 4
    },
    "dove_fly_right": {
     "row": 10,
     "frames": 6,
     "fps": 12
    },
    "dove_fly_left": {
     "row": 11,
     "frames": 6,
     "fps": 12
    },
    "crow_fly_right": {
     "row": 12,
     "frames": 6,
     "fps": 12
    },
    "crow_fly_left": {
     "row": 13,
     "frames": 6,
     "fps": 12
    },
    "crow_walk_right": {
     "row": 14,
     "frames": 2,
     "fps": 4
    },
    "crow_walk_left": {
     "row": 15,
     "frames": 2,
     "fps": 4
    },
    "crow_caw_right": {
     "row": 16,
     "frames": 2,
     "fps": 4
    },
    "crow_caw_left": {
     "row": 17,
     "frames": 2,
     "fps": 4
    },
    "kite_glide_right": {
     "row": 18,
     "frames": 2,
     "fps": 4
    },
    "kite_glide_left": {
     "row": 19,
     "frames": 2,
     "fps": 4
    },
    "kite_fly_right": {
     "row": 20,
     "frames": 6,
     "fps": 12
    },
    "kite_fly_left": {
     "row": 21,
     "frames": 6,
     "fps": 12
    },
    "heron_stand_right": {
     "row": 22,
     "frames": 2,
     "fps": 4
    },
    "heron_stand_left": {
     "row": 23,
     "frames": 2,
     "fps": 4
    },
    "heron_fish_right": {
     "row": 24,
     "frames": 3,
     "fps": 5
    },
    "heron_fish_left": {
     "row": 25,
     "frames": 3,
     "fps": 5
    },
    "heron_walk_right": {
     "row": 26,
     "frames": 2,
     "fps": 4
    },
    "heron_walk_left": {
     "row": 27,
     "frames": 2,
     "fps": 4
    },
    "heron_fly_right": {
     "row": 28,
     "frames": 6,
     "fps": 12
    },
    "heron_fly_left": {
     "row": 29,
     "frames": 6,
     "fps": 12
    }
   },
   "anchor": [
    12,
    20
   ],
   "kind": "birds"
  },
  "scarecrow": {
   "file": "assets/sprites/scarecrow.png",
   "fw": 32,
   "fh": 48,
   "w": 128,
   "h": 48,
   "anims": {
    "sway": {
     "row": 0,
     "frames": 4,
     "fps": 3
    }
   },
   "anchor": [
    16,
    46
   ],
   "kind": "object"
  }
 }
};
