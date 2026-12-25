// 143, 297: Aurel's statues of the guardians, carved from the guardians' own art (tools/sprites/statues.py builds
// statues.png with guardians.png), so a guardian painted again has its new statue with nothing changed here.
import { STATUE_ART } from '../data/guardianSheet.js';
import { r } from './pixel.js';
import { sheet, ready } from './sheets.js';

const { w: W, h: H, foot: FOOT, order, tall } = STATUE_ART;
const PLAIN = 30;   // px tall, the block that stands in until the sheet has loaded
export const statueTall = (boss) => tall[order.indexOf(boss)] ?? PLAIN;
export const statuesReady = () => ready('statues');

// The statue of boss on the tile whose top left is (X, Y).
export function drawStatue(c, X, Y, boss) {
  const i = order.indexOf(boss);
  if (i >= 0 && statuesReady()) return c.drawImage(sheet('statues').img, i * W, 0, W, H, X + 8 - W / 2, Y + 15 - FOOT, W, H);
  r(c, X - 2, Y + 7, 20, 8, '#8d8a84'); r(c, X - 2, Y + 7, 20, 1, '#b8b4ac'); r(c, X, Y + 13, 16, 1, '#6b6862');
  r(c, X + 2, Y - 12, 12, 19, '#9f9a90'); r(c, X + 4, Y - 15, 8, 5, '#c9c4ba'); r(c, X + 3, Y - 10, 1, 16, '#c9c4ba');
}
// Its picture for a menu, z px square: from its top down, a pixel for a pixel at 32 (a small one whole, a tall one to the waist).
export const STATUE_ICON = 32;
export function drawStatueIcon(g, boss, z) {
  const k = z / STATUE_ICON, lines = Math.max(statueTall(boss) + 1, STATUE_ICON);
  g.save(); g.imageSmoothingEnabled = false; g.scale(k, k); drawStatue(g, 8, lines - 16, boss); g.restore();
}
