// v391 (roadmap 123b): a roaring floor in the Bellows. The ladders stand far across the halls, the shortest way there
// clear of rocks, a chest by them; more lines of vents than usual, on a quicker beat (data/floors.js bellows vents,
// laid by systems/vents.js once the floor's pieces are down). Cross between the blasts.
import { r } from '../../render/pixel.js';
import { FLOORS } from '../../data/floors.js';
import { MINE } from '../mine.js';
import { defineFloor } from '../floorTypes.js';
import { along, openExits, rewardChest, clearWay } from '../floorKit.js';

defineFloor('bellows', {
  layout({ g, spots, roll }) {
    if (!spots.length) return;
    const [x, y] = along(spots, 0.95, roll);
    clearWay(g, x, y);
    openExits(x, y, roll);
    rewardChest(x, y);
    if (MINE.vents) MINE.vents = { ...MINE.vents, ...FLOORS.bellows.vents };
  },
  openGoal: true,
  icon: (c, x, y) => { r(c, x - 3, y + 1, 7, 2, '#4a4048'); r(c, x - 2, y - 3, 2, 4, '#ff6020'); r(c, x + 1, y - 4, 2, 5, '#ffb040'); },   // a vent blasting
});
