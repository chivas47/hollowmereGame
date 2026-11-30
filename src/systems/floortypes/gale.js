// v392 (roadmap 123c): a gale on the Ash Slopes. The ladders stand far across the slopes, the shortest way there clear of
// rocks, a chest by them; the gusts (systems/gusts.js) come every few seconds, harder and longer, always blowing from the
// ladders' side toward the landing (data/floors.js gale gust). Lean into it, and keep off the ledges.
import { r } from '../../render/pixel.js';
import { FLOORS } from '../../data/floors.js';
import { MINE } from '../mine.js';
import { defineFloor } from '../floorTypes.js';
import { along, openExits, rewardChest, clearWay } from '../floorKit.js';

defineFloor('gale', {
  layout({ g, spots, roll }) {
    if (!spots.length) return;
    const [x, y] = along(spots, 0.95, roll);
    clearWay(g, x, y);
    openExits(x, y, roll);
    rewardChest(x, y);
    const dx = 2 - x, dy = 1 - y;   // from the ladders toward the landing
    if (MINE.gust) MINE.gust = { ...MINE.gust, ...FLOORS.gale.gust, from: Math.abs(dy) >= Math.abs(dx) ? (dy < 0 ? 'up' : 'down') : (dx < 0 ? 'left' : 'right') };
  },
  openGoal: true,
  icon: (c, x, y) => { r(c, x - 3, y - 2, 6, 1, '#d8d4cc'); r(c, x - 1, y, 6, 1, '#d8d4cc'); r(c, x - 3, y + 2, 5, 1, '#d8d4cc'); },   // wind
});
