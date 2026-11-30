// v393 (roadmap 123d): a smoke-lost floor in the Smoke Crown. More banks, and bigger (data/floors.js smoke, laid by
// systems/smoke.js once the floor is finished); the ladders far across, the shortest way there clear of rocks, a chest by
// them. Their sign glows over the smoke: follow it.
import { r } from '../../render/pixel.js';
import { FLOORS } from '../../data/floors.js';
import { MINE } from '../mine.js';
import { defineFloor } from '../floorTypes.js';
import { along, openExits, rewardChest, clearWay } from '../floorKit.js';

defineFloor('smoke', {
  layout({ g, spots, roll }) {
    if (!spots.length) return;
    const [x, y] = along(spots, 0.95, roll);
    clearWay(g, x, y);
    openExits(x, y, roll);
    rewardChest(x, y);
    if (MINE.smoke) MINE.smoke = { ...MINE.smoke, ...FLOORS.smoke.smoke };
  },
  openGoal: true,
  icon: (c, x, y) => { r(c, x - 3, y - 1, 7, 4, '#8a8680'); r(c, x - 2, y - 3, 4, 2, '#a8a49c'); r(c, x + 1, y - 4, 2, 2, '#c8c4bc'); },   // a cloud of smoke
});
