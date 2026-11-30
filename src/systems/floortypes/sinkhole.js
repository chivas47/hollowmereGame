// v383 (roadmap 122b): a sinkhole floor in the Drifts. No ladder rock: the sand has already given way in a few places
// (data/floors.js sinkhole holes), spread across the floor; the only way on is down through one (systems/sinkholes.js:
// SINK's fall, onto a plain floor). The nearest are kept away from the landing, so you cross the sand to reach one.
import { r } from '../../render/pixel.js';
import { FLOORS } from '../../data/floors.js';
import { SAND, SINKHOLE } from '../../data/sunken.js';
import { distances } from '../hollowGen.js';
import { defineFloor } from '../floorTypes.js';
import { grid } from '../floorKit.js';

defineFloor('sinkhole', {
  layout({ g, roll }) {
    const d = distances(g, 2, 1), sand = [];
    g.forEach((row, y) => row.forEach((t, x) => { if (t === SAND && d[y][x] > 8) sand.push([x, y, d[y][x]]); }));
    const [a, b] = FLOORS.sinkhole.holes, n = Math.min(sand.length, a + Math.floor(roll() * (b - a + 1))), placed = [];
    for (let tries = 0; placed.length < n && tries < 200; tries++) {   // spread out: no two within four tiles
      const [x, y] = sand[Math.floor(roll() * sand.length)];
      if (placed.some(([px, py]) => Math.abs(px - x) + Math.abs(py - y) < 4)) continue;
      g[y][x] = SINKHOLE; placed.push([x, y]);
    }
  },
  ready: () => grid().some((row) => row.includes(SINKHOLE)),
  icon: (c, x, y) => { r(c, x - 3, y - 1, 7, 3, '#c9a66c'); r(c, x - 2, y - 1, 5, 2, '#0a0705'); r(c, x - 3, y - 3, 2, 1, '#c9a66c'); r(c, x + 2, y - 3, 2, 1, '#c9a66c'); },   // a hole in the sand
});
