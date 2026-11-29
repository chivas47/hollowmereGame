// v380 (roadmap 121d; v379): an ice field (the Frost Halls). Most of the floor iced over, a chest far out on the ice;
// the ladder under a rock as ever.
import { r } from '../../render/pixel.js';
import { FLOORS } from '../../data/floors.js';
import { ICE } from '../../data/hollow.js';
import { distances, freeze } from '../hollowGen.js';
import { placeChest } from '../treasure.js';
import { defineFloor } from '../floorTypes.js';

defineFloor('icefield', {
  layout({ g, roll }) {
    freeze(g, roll, FLOORS.icefield.freeze);
    const d = distances(g, 2, 1), ice = [];
    g.forEach((row, y) => row.forEach((t, x) => { if (t === ICE.tile && d[y][x] > 10) ice.push([x, y, d[y][x]]); }));
    if (!ice.length) return;
    ice.sort((p, q) => q[2] - p[2]);
    const [x, y] = ice[Math.floor(roll() * Math.min(6, ice.length))];
    placeChest(x, y);
  },
  openGoal: true,
  icon: (c, x, y) => { r(c, x - 1, y - 3, 2, 6, '#c8e0ea'); r(c, x - 3, y - 1, 6, 2, '#c8e0ea'); r(c, x, y, 1, 1, '#ffffff'); },   // ice
});
