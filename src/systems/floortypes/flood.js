// v388 (roadmap 122h): a flooding floor in the Drowned Necropolis. The ladders stand on the highest ground (the open
// tile farthest from the water), the shortest way there clear of rocks, a chest by them; the water (systems/floods.js)
// pours in fast and cold (data/floors.js flood): wading costs health. A race against the water.
import { r } from '../../render/pixel.js';
import { FLOORS } from '../../data/floors.js';
import { MINE } from '../mine.js';
import { stepsFromWater } from '../floods.js';
import { defineFloor } from '../floorTypes.js';
import { openExits, rewardChest, clearWay } from '../floorKit.js';

defineFloor('flood', {
  layout({ g, spots, roll }) {
    if (!spots.length) return;
    const d = stepsFromWater(g), high = spots.filter(([x, y]) => d[y][x] >= 0).sort((A, B) => d[B[1]][B[0]] - d[A[1]][A[0]] || B[2] - A[2]);
    const [x, y] = high[0] || spots[spots.length - 1];
    clearWay(g, x, y);
    openExits(x, y, roll);
    rewardChest(x, y);
    if (MINE.flood) MINE.flood = { ...MINE.flood, ...FLOORS.flood.flood };
  },
  openGoal: true,
  icon: (c, x, y) => { r(c, x - 3, y + 1, 7, 2, '#1d3438'); r(c, x - 3, y, 7, 1, '#4a7a80'); r(c, x, y - 4, 1, 4, '#a8e8e0'); r(c, x - 1, y - 2, 3, 1, '#a8e8e0'); },   // water rising
});
