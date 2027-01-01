// v387 (roadmap 122g): the Umbrite Veins' tremors (data/sunken.js tremor, MINE.tremor: a floor type may sharpen them).
// Every few seconds the cavern shakes: stones fall near you, one where you stand; a shadow grows under each for `warn`
// seconds first. A stone that lands on you costs `hurt` of your health and throws you clear; wherever it lands it
// becomes a rock (new ore to mine), never on a ladder, a chest, a door or the landing, and never where a creature is
// cornered into it. Moving is the answer; standing still to mine is the gamble. Holds still in a cutscene (a floor
// clock, systems/mine.js), and stops on any floor without tremors.
import { mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { emit, notify, retile, changed } from '../core/events.js';
import { addLayer } from '../core/registry.js';
import { r } from '../render/pixel.js';
import { MAPS } from '../data/maps.js';
import { ROCKS } from '../data/minerals.js';
import { zoneOf } from '../data/zones.js';
import { MINE, addFloorClock, onFloorGone } from './mine.js';
import { playerTile, placePlayer } from './world.js';
import { everyoneOn } from './partner.js';
import { hurtPlayer } from './health.js';
import { shake } from './animation.js';
import { TILE } from '../data/tiles.js';

const falling = [];   // [{ x, y, t, of }]: stones on their way down, seconds left (of: the warning's length)
let next = null;      // seconds to the next tremor
onFloorGone(() => { falling.length = 0; next = null; });
export const stonesFalling = () => falling.map((f) => ({ ...f }));
const span = ([a, b]) => a + Math.random() * (b - a);

// Where stones may land: open floor (not the landing), nothing on it. Near (x, y), within `near` tiles.
function spots(x, y, near) {
  const g = MAPS.mine.grid, out = [];
  for (let b = y - near; b <= y + near; b++) for (let a = x - near; a <= x + near; a++) if (g[b]?.[a] === TILE.caveFloor && !(a <= 4 && b <= 4)) out.push([a, b]);
  return out;
}
// The cavern shakes: stones start to fall, one on your tile (if it is open floor) and the rest near it. 449: one on each
// farmer, and a fall round each, but two standing together share the one fall.
export function tremor() {
  const P = MINE.tremor, pick = [], at = [];
  everyoneOn('mine', () => {
    const { tx, ty } = playerTile(), near = spots(tx, ty, P.near), together = at.some(([x, y]) => Math.max(Math.abs(x - tx), Math.abs(y - ty)) <= P.near);
    const n = together ? 0 : pick.length + Math.round(span(P.rocks));
    at.push([tx, ty]);
    if (MAPS.mine.grid[ty]?.[tx] === TILE.caveFloor && !(tx <= 4 && ty <= 4)) pick.push([tx, ty]);
    while (pick.length < n && near.length) pick.push(near.splice(Math.floor(Math.random() * near.length), 1)[0]);
  });
  for (const [x, y] of pick) if (!falling.some((f) => f.x === x && f.y === y)) falling.push({ x, y, t: P.warn, of: P.warn });
  shake(2, 0.5);   // the screen shakes (unless motion is turned down)
  emit('sfx', 'boom');
  return pick;
}
// A stone lands: a rock there (its ore by the floor's own rule), and whoever stood on it hurt and thrown clear.
function land(f) {
  const g = MAPS.mine.grid;
  if (g[f.y]?.[f.x] !== TILE.caveFloor) return;   // something took the tile meanwhile (a ladder opened there)
  const Z = zoneOf(MINE.zone), t = Z.rock(Math.random(), MINE.floor, false);
  g[f.y][f.x] = t; MINE.rocks[`${f.x},${f.y}`] = { hp: ROCKS[t].hp };
  retile('mine', [[f.x, f.y]]);
  everyoneOn('mine', () => {
    const { tx, ty } = playerTile();
    if (f.x !== tx || f.y !== ty) return;
    hurtPlayer(Math.round(me().maxHp * MINE.tremor.hurt), f.x * T + 8, f.y * T - 8, { type: 'environmental' });
    if (me().map !== 'mine') return;   // it knocked them out
    const clear = spots(tx, ty, 2).sort((A, B) => Math.hypot(A[0] - tx, A[1] - ty) - Math.hypot(B[0] - tx, B[1] - ty))[0];
    if (clear) placePlayer('mine', clear[0], clear[1], me().dir);
    notify('A stone crashes down on you!');
  });
  changed();
}
export function tremorTurn(dt) {
  if (mapNow() !== 'mine' || !MINE.tremor) return;
  for (let i = falling.length - 1; i >= 0; i--) if ((falling[i].t -= dt) <= 0) land(falling.splice(i, 1)[0]);
  if (next === null) next = span(MINE.tremor.every);
  if ((next -= dt) <= 0) { next = span(MINE.tremor.every); tremor(); }
}
addFloorClock(tremorTurn);

// The warning under each falling stone, readable on any floor: a pale ring that closes in on the tile as the stone nears,
// dust trickling down into it, and the stone itself the last moment (over the floor, under everyone: 9).
addLayer(9, (c) => {
  if (mapNow() !== 'mine' || !falling.length) return;
  const now = performance.now() / 1000;
  for (const f of falling) {
    const k = 1 - Math.max(0, f.t) / f.of, X = f.x * T, Y = f.y * T, inset = Math.round(6 * (1 - k)), a = 0.45 + 0.5 * k;
    c.fillStyle = `rgba(10,6,16,${0.2 + 0.35 * k})`; c.fillRect(X + 2, Y + 4, T - 4, T - 6);   // the shadow
    c.fillStyle = `rgba(232,216,255,${a})`;   // the ring, closing in
    const s0 = inset, s1 = T - inset;
    c.fillRect(X + s0, Y + s0, s1 - s0, 1); c.fillRect(X + s0, Y + s1 - 1, s1 - s0, 1); c.fillRect(X + s0, Y + s0, 1, s1 - s0); c.fillRect(X + s1 - 1, Y + s0, 1, s1 - s0);
    for (let i = 0; i < 3; i++) { const dy = ((now * 40 + i * 7 + f.x * 3) % 14); r(c, X + 4 + i * 4, Y - 8 + dy, 1, 2, `rgba(200,190,210,${a})`); }   // dust
    if (f.t < 0.3) r(c, X + 5, Y - 10 + Math.round(k * 12), 6, 5, '#6a6272');   // the stone itself, the last moment
  }
});
