// v391 (roadmap 123b): the Ember Vent's Bellows: lines of fire vents across the halls (data/climbs.js vents, MINE.vents:
// a floor type may add lines and quicken the beat). As the floor is laid out, a few lines of grates (VENT_GRATE) are set
// across narrow parts of the halls, apart from one another and from the landing; each line keeps its own beat: it
// glows for `warn` seconds, blasts fire for `blast` seconds, then rests. Standing on a blasting grate costs `hurt` of
// your health. A floor clock (systems/mine.js): the fire holds still in a cutscene. lines(): the lines, for tests and the simulator.
import { mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, retile } from '../core/events.js';
import { addLayer } from '../core/registry.js';
import { r } from '../render/pixel.js';
import { MAPS } from '../data/maps.js';
import { VENT_GRATE } from '../data/climbs.js';
import { ROCKS } from '../data/minerals.js';
import { MINE, addFloorClock } from './mine.js';
import { distances } from './hollowGen.js';
import { playerTile, mover } from './world.js';
import { everyoneOn } from './partner.js';
import { hurtPlayer } from './health.js';
import { TILE } from '../data/tiles.js';

let LINES = [], t = 0;
export const lines = () => LINES;
const span = ([a, b], roll) => a + roll() * (b - a);
// A line's phase now: 'rest', 'warn' or 'blast'.
export function phaseOf(line, at = t) {
  const k = ((at + line.offset) % line.period + line.period) % line.period, V = MINE.vents;
  return k < line.period - V.warn - V.blast ? 'rest' : k < line.period - V.blast ? 'warn' : 'blast';
}
// Narrow runs across a hall: two to five tiles of floor (or rocks on it) with wall at both ends, across or down.
const across = (t) => t === TILE.caveFloor || !!ROCKS[t];
function runsAt(g, x, y) {
  const out = [];
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    let a = 0, b = 0;
    while (across(g[y - dy * (a + 1)]?.[x - dx * (a + 1)])) a++;
    while (across(g[y + dy * (b + 1)]?.[x + dx * (b + 1)])) b++;
    const len = a + b + 1, end1 = g[y - dy * (a + 1)]?.[x - dx * (a + 1)], end2 = g[y + dy * (b + 1)]?.[x + dx * (b + 1)];
    if (len >= 2 && len <= 5 && end1 === TILE.caveWall && end2 === TILE.caveWall) out.push(Array.from({ length: len }, (_, i) => [x + dx * (i - a), y + dy * (i - a)]));
  }
  return out;
}
// The floor's lines of vents (want: how many, else the band's number).
export function layVents(g, roll, want = null) {
  LINES = []; t = 0;
  const V = MINE.vents;
  if (!V) return LINES;
  const d = distances(g, 2, 1), n = want ?? Math.round(span(V.lines, roll)), tries = [];
  g.forEach((row, y) => row.forEach((c, x) => { if (across(c) && d[y][x] > 6) tries.push([x, y]); }));
  for (let k = 0; k < 300 && LINES.length < n && tries.length; k++) {
    const [x, y] = tries.splice(Math.min(tries.length - 1, Math.floor(roll() * tries.length)), 1)[0], runs = runsAt(g, x, y);
    const run = runs[Math.floor(roll() * runs.length)];
    if (!run || run.some(([a, b]) => `${a},${b}` === MINE.ladder) || LINES.some((l) => l.cells.some(([a, b]) => run.some(([c, e]) => Math.abs(a - c) + Math.abs(b - e) < 4)))) continue;   // never over the ladder's rock
    for (const [a, b] of run) { delete MINE.rocks[`${a},${b}`]; g[b][a] = VENT_GRATE; }   // a vent line clears its rocks
    LINES.push({ cells: run, period: span(V.period, roll), offset: roll() * 10 });
  }
  return LINES;
}
// Once the floor is finished (after every layout hook: a floor type may have quickened the vents, data/floors.js bellows).
on('mine:floor', ({ rng }) => { LINES = []; t = 0; if (!MINE.vents) return; layVents(MAPS.mine.grid, rng); retile('mine', LINES.flatMap((l) => l.cells)); });

const burnt = { you: 0, p2: 0 };   // seconds before the same blast can burn each farmer again
export function ventTurn(dt) {
  if (mapNow() !== 'mine' || !MINE.vents || !LINES.length) return;
  const before = LINES.map((l) => phaseOf(l));
  t += dt;
  const bursts = LINES.filter((l, i) => before[i] !== 'blast' && phaseOf(l) === 'blast'), blasting = LINES.filter((l) => phaseOf(l) === 'blast');
  let heard = false;
  everyoneOn('mine', () => {   // 449: each farmer there
    const { tx, ty } = playerTile(), who = mover();
    burnt[who] = Math.max(0, burnt[who] - dt);
    heard ||= bursts.some((l) => l.cells.some(([x, y]) => Math.abs(x - tx) + Math.abs(y - ty) <= 6));   // only the lines near you
    if (!burnt[who] && blasting.some((l) => l.cells.some(([x, y]) => x === tx && y === ty))) { burnt[who] = MINE.vents.blast; hurtPlayer(Math.max(1, Math.round(me().maxHp * MINE.vents.hurt)), me().x, me().y + T, { type: 'fire' }); }
  });
  if (heard) emit('sfx', 'emberAlert');
}
addFloorClock(ventTurn);

// The fire, readable on its beat: a dull grate at rest, a glow that brightens while it warns, flames while it blasts
// (over the floor, under everyone: 9).
addLayer(9, (c) => {
  if (mapNow() !== 'mine' || !LINES.length) return;
  const now = performance.now() / 1000;
  for (const l of LINES) {
    const ph = phaseOf(l);
    if (ph === 'rest') continue;
    for (const [x, y] of l.cells) {
      const X = x * T, Y = y * T;
      if (ph === 'warn') { const a = 0.25 + 0.35 * Math.abs(Math.sin(now * 10)); c.fillStyle = `rgba(255,140,40,${a})`; c.fillRect(X + 2, Y + 2, T - 4, T - 4); continue; }
      for (let i = 0; i < 4; i++) { const hgt = 8 + Math.round(Math.sin(now * 20 + i * 1.7 + x) * 3); r(c, X + 1 + i * 4, Y + 14 - hgt, 3, hgt, i % 2 ? '#ffb040' : '#ff6020'); r(c, X + 2 + i * 4, Y + 15 - hgt, 1, 2, '#fff0a0'); }
    }
  }
});
