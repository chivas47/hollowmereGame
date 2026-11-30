// v387 (roadmap 122g): a quaking floor in the Umbrite Veins. The ladders stand far across the floor in sight, the
// shortest way there clear of rocks, a chest by them; the tremors (systems/tremors.js) come every few seconds with
// more stones (data/floors.js quake tremor). Stones that land on the way become rocks: the way can close behind you.
import { r } from '../../render/pixel.js';
import { FLOORS } from '../../data/floors.js';
import { MINE } from '../mine.js';
import { defineFloor } from '../floorTypes.js';
import { along, openExits, rewardChest, clearWay } from '../floorKit.js';

defineFloor('quake', {
  layout({ g, spots, roll }) {
    if (!spots.length) return;
    const [x, y] = along(spots, 0.92, roll);
    clearWay(g, x, y);
    openExits(x, y, roll);
    rewardChest(x, y);
    if (MINE.tremor) MINE.tremor = { ...MINE.tremor, ...FLOORS.quake.tremor };
  },
  openGoal: true,
  icon: (c, x, y) => { r(c, x - 3, y + 1, 6, 2, '#5a5260'); r(c, x - 1, y - 3, 3, 3, '#8a7a98'); r(c, x - 4, y - 2, 1, 1, '#c8b8e0'); r(c, x + 3, y - 1, 1, 1, '#c8b8e0'); },   // a falling stone
});
