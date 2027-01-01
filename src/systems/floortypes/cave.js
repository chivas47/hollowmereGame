// v380 (roadmap 121d; v378, v379): a caving floor and an eruption: the ladder in sight at the far end; after `start`
// seconds the floor fills from the landing outward with `fill` (rubble, or lava) at `speed` steps a second, cracking
// `warn` steps ahead; caught, you lose `hurt` of your health and scramble ahead of it. The shortest way to the ladder
// is kept clear of rocks and the second ladder stands in the safe end, so the race can always be won.
// Fix (caving pockets): the safe end is the tiles at least `end - safe` steps from the landing that join up with the
// ladder (`hold`); before, any such tile held, so a far dead-end pocket never fell and a farmer who ran into it was
// walled in by rubble. Now everything else falls, so being caught always scrambles you towards the ladder.
import { mapNow, me } from '../../core/game.js';
import { emit, notify, retile } from '../../core/events.js';
import { r } from '../../render/pixel.js';
import { FLOORS, CRACKING } from '../../data/floors.js';
import { MINE } from '../mine.js';
import { distances } from '../hollowGen.js';
import { playerTile, placePlayer } from '../world.js';
import { everyoneOn } from '../partner.js';
import { hurtPlayer } from '../health.js';
import { defineFloor } from '../floorTypes.js';
import { state, grid, along, openExits, rewardChest, clearWay } from '../floorKit.js';
import { TILE } from '../../data/tiles.js';

function layout({ g, spots, roll }) {
  if (!spots.length) return;
  const C = FLOORS[MINE.type], [lx, ly] = along(spots, 0.95, roll);
  clearWay(g, lx, ly);   // the shortest way, clear of rocks
  const steps = distances(g, 2, 1), end = steps[ly][lx], hold = new Set([`${lx},${ly}`]), q = [[lx, ly]];
  for (let i = 0; i < q.length; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = q[i][0] + a, y = q[i][1] + b;
    if (steps[y]?.[x] >= end - C.safe && !hold.has(`${x},${y}`)) { hold.add(`${x},${y}`); q.push([x, y]); }
  }
  const safe = (x, y) => hold.has(`${x},${y}`);
  let last = 0;   // the farthest step that falls: past it, the floor holds
  steps.forEach((row, y) => row.forEach((s, x) => { if (s >= 0 && !safe(x, y)) last = Math.max(last, s); }));
  state().cave = { t: -C.start, steps, hold, last, end, tick: 0 };
  openExits(lx, ly, roll, safe);   // the second ladder in the safe end
  rewardChest(lx, ly);
}
function update(dt) {
  const c = state().cave, C = FLOORS[MINE.type];
  if (!c || mapNow() !== 'mine') return;
  c.t += dt; c.tick -= dt;
  if (c.t < 0 || c.tick > 0) return;
  c.tick = 0.25;   // it comes in steps, four a second
  const front = c.t * C.speed, g = grid();
  const safe = (x, y) => c.hold.has(`${x},${y}`);
  if (front > c.last + C.warn + 1) return;   // all but the ladder's end has fallen
  const moved = [];
  g.forEach((row, y) => row.forEach((t, x) => {
    const s = c.steps[y][x];
    if (s < 0 || t === TILE.caveWall || t === C.fill || t === TILE.ladderUp || t === TILE.ladderDown || t === TILE.chest || safe(x, y)) return;
    if (s < front) { row[x] = C.fill; delete MINE.rocks[`${x},${y}`]; moved.push([x, y]); }
    else if (s < front + C.warn && t === TILE.caveFloor) { row[x] = CRACKING; moved.push([x, y]); }
  }));
  if (!moved.length) return;
  if (!c.started) { c.started = true; emit('sfx', 'boom'); notify(C.begin); }
  retile('mine', moved);   // v381: only the tiles that fell or cracked are painted again
  everyoneOn('mine', () => { const p = playerTile(); if (g[p.ty]?.[p.tx] === C.fill) caught(c, g, front, safe); });   // 449: either farmer
}
// Caught by it: hurt, and scrambled ahead of it.
function caught(c, g, front, safe) {
  const C = FLOORS[MINE.type];
  hurtPlayer(Math.round(me().maxHp * C.hurt), me().x, me().y - 20, { type: 'environmental' });
  if (me().map !== 'mine') return;   // it knocked them out
  let best = null;   // the nearest standing tile ahead of the fall that leads on to the ladder, else the safe end
  g.forEach((row, y) => row.forEach((t, x) => {
    const s = c.steps[y][x];
    if ((t !== TILE.caveFloor && t !== CRACKING) || s < 0 || (!safe(x, y) && s < front + 1)) return;
    if (!best || s < best[2]) best = [x, y, s];
  }));
  if (best) placePlayer('mine', best[0], best[1], me().dir);
  notify(C.caught);
}
const goal = () => { const c = state().cave; const F = FLOORS[MINE.type]; return c?.t < 0 ? F.soon.replace('{s}', Math.ceil(-c.t)) : F.goal; };
defineFloor('collapse', { layout, update, goal, openGoal: true,
  icon: (c, x, y) => { r(c, x - 3, y, 3, 2, '#8a8580'); r(c, x, y - 1, 3, 3, '#a8a29a'); r(c, x - 1, y - 3, 2, 2, '#8a8580'); } });   // falling rock
defineFloor('eruption', { layout, update, goal, openGoal: true,
  icon: (c, x, y) => { r(c, x - 1, y - 3, 2, 2, '#ffd98a'); r(c, x - 2, y - 1, 4, 3, '#e9862a'); r(c, x - 3, y + 1, 6, 1, '#c8352f'); } });   // a lava drop
