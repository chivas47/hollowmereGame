// v388 (roadmap 122h): the Drowned Necropolis' rising water (data/sunken.js flood, MINE.flood: a floor type may make
// it faster and cold). Each floor tile knows how many steps it lies from the water (worked out as the floor is laid
// out); from `start` seconds after you arrive, every `every` seconds the water climbs one step further, up to `most`.
// Open floor it reaches turns to floodwater (FLOOD: walkable, slow, data/surfaces.js wade); a rock it reaches stands in
// it (it leaves floodwater when broken). The landing never floods. With chill, wading costs that share of your health a
// second. A floor clock (systems/mine.js): the water holds still in a cutscene.
import { mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, retile, changed } from '../core/events.js';
import { MAPS } from '../data/maps.js';
import { WATER } from '../data/hollow.js';
import { FLOOD } from '../data/sunken.js';
import { MINE, onLayout, addFloorClock, tellBelow } from './mine.js';
import { isOpen } from './hollowGen.js';
import { playerTile, mover } from './world.js';
import { everyoneOn } from './partner.js';
import { hurtPlayer } from './health.js';
import { TILE } from '../data/tiles.js';

const cold = { you: 0, p2: 0 };   // seconds each farmer has stood in it
let reach = null, t = 0, level = -1;   // reach: steps from the water for each tile (-1: never floods)
on('game:loaded', () => { reach = null; });   // worked out again as each floor is laid out (onLayout below)
export const floodLevel = () => level;
// How far each open tile lies from the water, on foot (0: beside it; -1: never floods: walls, water, the landing).
export function stepsFromWater(g) {
  const out = g.map((row) => row.map(() => -1)), q = [];
  const ok = (x, y) => isOpen(g[y]?.[x]) && !(x <= 4 && y <= 4);
  g.forEach((row, y) => row.forEach((c, x) => {
    if (ok(x, y) && [[0, 1], [1, 0], [-1, 0], [0, -1]].some(([a, b]) => g[y + b]?.[x + a] === WATER)) { out[y][x] = 0; q.push([x, y]); }
  }));
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const nx = x + a, ny = y + b; if (out[ny]?.[nx] === -1 && ok(nx, ny)) { out[ny][nx] = out[y][x] + 1; q.push([nx, ny]); } }
  }
  return out;
}
// After the floor (and its type's pieces) are laid out: the water starts low.
onLayout(({ g }) => { t = 0; level = -1; cold.you = cold.p2 = 0; reach = MINE.flood ? stepsFromWater(g) : null; });
// The water climbs to `to` steps: every open floor tile within them floods; rocks within stand in floodwater.
function rise(to) {
  const g = MAPS.mine.grid, cells = [];
  g.forEach((row, y) => row.forEach((c, x) => {
    const d = reach?.[y]?.[x];
    if (d < 0 || d > to) return;
    if (c === TILE.caveFloor) { row[x] = FLOOD; cells.push([x, y]); }
    else if (MINE.rocks[`${x},${y}`] && !MINE.rocks[`${x},${y}`].under) MINE.rocks[`${x},${y}`].under = FLOOD;
  }));
  retile('mine', cells);
  if (level === 0) tellBelow(MINE.flood.chill ? 'Black water pours in, cold enough to hurt!' : 'The black water is rising.');
  changed();
}
// One step of time (chill: whether the cold of the water may hurt you; the delve simulator moves no farmer).
export function floodTurn(dt, { chill = true } = {}) {
  if (mapNow() !== 'mine' || !MINE.flood || !reach) return;
  const F = MINE.flood;
  t += dt;
  const want = Math.min(F.most, Math.floor((t - F.start) / F.every));
  while (level < want) { level++; rise(level); }
  if (!chill || !F.chill) return;
  everyoneOn('mine', () => {   // 449: each farmer in it
    const { tx, ty } = playerTile(), who = mover();
    if (MAPS.mine.grid[ty]?.[tx] !== FLOOD) { cold[who] = 0; return; }
    if ((cold[who] += dt) >= 1) { cold[who] -= 1; hurtPlayer(Math.max(1, Math.round(me().maxHp * F.chill)), me().x, me().y + T, { type: 'frost' }); }
  });
}
addFloorClock(floodTurn);
