// v391 (roadmap 123b): a slag lake in the Slag Galleries. A chest stands on one tile of ground out in a lava lake, as
// far from the landing as there is lava all round; cool a way out to it with the watering can (systems/quench.js). The
// ladder hides under a rock as on any floor, so a dry can only costs you the chest. With no lake deep enough, the
// chest stands where a reward chest would (its sign promised one).
import { r } from '../../render/pixel.js';
import { LAVA } from '../../data/hollow.js';
import { defineFloor } from '../floorTypes.js';
import { along, rewardChest } from '../floorKit.js';
import { placeChest } from '../treasure.js';
import { TILE } from '../../data/tiles.js';

const ring = (g, x, y) => [-1, 0, 1].every((b) => [-1, 0, 1].every((a) => (a === 0 && b === 0) || g[y + b]?.[x + a] === LAVA.tile));
defineFloor('quench', {
  layout({ g, spots, roll }) {
    const deep = [];
    g.forEach((row, y) => row.forEach((t, x) => { if (t === LAVA.tile && ring(g, x, y)) deep.push([x, y]); }));
    if (deep.length) {
      const [x, y] = deep.sort((A, B) => (B[0] + B[1]) - (A[0] + A[1]))[Math.floor(roll() * Math.min(3, deep.length))];
      g[y][x] = TILE.caveFloor; placeChest(x, y);
      return;
    }
    if (spots.length) { const [x, y] = along(spots, 0.8, roll); rewardChest(x, y); }
  },
  icon: (c, x, y) => { r(c, x - 3, y - 1, 7, 4, '#c8501e'); r(c, x - 1, y - 3, 3, 3, '#e9c46a'); r(c, x - 1, y - 3, 3, 1, '#fff3c4'); },   // a chest in the lava
});
