// v380 (roadmap 121d): what every floor type (systems/floortypes/) builds with: the floor's own state, where things
// can go, the marked ladders, and rewards. Kept apart from the engine (systems/floors.js) and the registry
// (systems/floorTypes.js), so a type module imports only this and the registry.
import { G, me } from '../core/game.js';
import { emit, changed, notify, retile } from '../core/events.js';
import { MAPS } from '../data/maps.js';
import { ITEMS } from '../data/items.js';
import { PLACEABLES } from '../data/crafting.js';
import { WEAPONS } from '../data/weapons.js';
import { chestLoot } from '../data/guild.js';
import { EXITS, drawExits } from '../data/floors.js';
import { specialIn, zoneOf } from '../data/zones.js';
import { distances } from './hollowGen.js';
import { MINE } from './mine.js';
import { placeChest } from './treasure.js';
import { giveFind, owns } from './gear.js';
import { addItem } from './quality.js';
import { TILE } from '../data/tiles.js';

// This floor's type and its own state (a fresh object each floor; floors are rebuilt every visit, nothing is saved).
export const here = { type: null, state: {} };
export const state = () => here.state;
export const grid = () => MAPS.mine.grid;

// Open floor tiles you can walk to from the landing (past its first four steps), nearest first: [x, y, steps].
export function walkable(g) {
  const d = distances(g, 2, 1), out = [];
  g.forEach((row, y) => row.forEach((t, x) => { if (t === TILE.caveFloor && d[y][x] > 4) out.push([x, y, d[y][x]]); }));
  return out.sort((a, b) => a[2] - b[2]);
}
// A tile some way along a walkable list: share 0 is the nearest to the landing, 1 the farthest (a little spread).
export const along = (list, share, roll) => list[Math.min(list.length - 1, Math.floor(list.length * Math.min(0.98, share + roll() * 0.1)))];
// The nearest open floor tile you can walk to from (x, y), `from` to `to` steps away (fits: a further test), or null.
export function nearOpen(x, y, from = 1, to = 4, fits = null) {
  const g = grid(), d = distances(g, x, y);
  let best = null;
  g.forEach((row, b) => row.forEach((t, a) => { if (t === TILE.caveFloor && d[b][a] >= from && d[b][a] <= to && (!fits || fits(a, b)) && (!best || d[b][a] < best[2])) best = [a, b, d[b][a]]; }));
  return best;
}

// v387: clears of rocks the shortest way on foot from the landing to (x, y), so a race can always be run (the caving
// floor's and the quake's).
export function clearWay(g, x, y) {
  const d = distances(g, x, y);
  for (let [a, b] = [2, 1], guard = 0; guard < 400 && d[b][a] > 0; guard++) {
    const next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => [a + i, b + j]).find(([i, j]) => d[j]?.[i] >= 0 && d[j][i] === d[b][a] - 1);
    if (!next) break;
    [a, b] = next;
    const k = `${a},${b}`, rock = MINE.rocks[k];
    if (rock) { g[b][a] = rock.under || TILE.caveFloor; delete MINE.rocks[k]; }   // a rock leaves its ground (sand, ice)
  }
}

// The floor below (a landmark or a lair, or null) and the types its ladders can lead to.
const below = (roll) => {
  const next = MINE.floor + 1, Z = zoneOf(MINE.zone), special = specialIn(MINE.zone, next, me());
  return { special, types: special ? [null] : drawExits(next, roll, undefined, { zone: MINE.zone, band: Z.bands?.of(next).id || null, lift: !!Z.lift }) };
};
// The way down opens at (x, y): a ladder there, and (unless the floor below is a landmark or a lair) a second one two
// to five steps away; each leads to a type of floor. fits(x, y): where the second may stand (a caving floor keeps it
// out of the fall).
export function openExits(x, y, roll = Math.random, fits = null) {
  const g = grid(), { special, types } = below(roll), spots = [[x, y]], first = !MINE.exits.length;
  g[y][x] = TILE.ladderDown;
  if (!special && EXITS > 1) {
    const d = distances(g, x, y), near = [];
    g.forEach((row, b) => row.forEach((t, a) => { if (t === TILE.caveFloor && d[b][a] >= 2 && d[b][a] <= 5 && (!fits || fits(a, b))) near.push([a, b]); }));
    const pick = near[Math.floor(roll() * near.length)];
    if (pick) { g[pick[1]][pick[0]] = TILE.ladderDown; spots.push(pick); }
  }
  MINE.exits = [...MINE.exits.filter((e) => grid()[e.y]?.[e.x] === TILE.ladderDown && !spots.some(([a, b]) => a === e.x && b === e.y)),
    ...spots.map(([a, b], i) => ({ x: a, y: b, type: types[i] || null, special: types[i] ? undefined : special }))];
  retile('mine', spots);
  if (first) emit('mine:ladder', { floor: MINE.floor, zone: MINE.zone });   // v390: any floor's first way down (the Smoke Peak's tide nuts follow it)
  return MINE.exits;
}
// Ladders at chosen tiles (a sealed seam's), one before a landmark or a lair.
export function placeExits(cells, roll) {
  const { special, types } = below(roll);
  MINE.exits = cells.slice(0, types.length).map(([x, y], i) => { grid()[y][x] = TILE.ladderDown; return { x, y, type: types[i] || null, special: types[i] ? undefined : special }; });
}

// A chest of the floor's depth on the nearest open floor within four steps of (x, y); with nowhere to stand it, its
// loot goes straight into the bag.
export function rewardChest(x, y) {
  const spot = nearOpen(x, y, 1, 4);
  if (!spot) { giveLoot(); return; }
  placeChest(spot[0], spot[1]);
  retile('mine', [[spot[0], spot[1]]]);
  notify('A chest stands nearby.');
}
// One roll of a treasure chest's loot (as systems/treasure.js openChest), straight into the bag.
export function giveLoot() {
  const S = me(), loot = chestLoot(MINE.eff).filter(([k]) => !(WEAPONS[k] && owns(k)));
  const [k, a, b] = loot[Math.floor(Math.random() * loot.length)], n = a + Math.floor(Math.random() * (b - a + 1));
  if (WEAPONS[k]) { giveFind(k, 'Among the spoils you found'); return; }
  if (PLACEABLES[k]) S.kit[k] = (S.kit[k] || 0) + n; else addItem(k, n);
  notify(`Among the spoils: ${n} ${PLACEABLES[k]?.name || ITEMS[k].name}.`);
  changed();
}
// Opens the way down near a tile with a chest beside it, and says so (the common end of a type's goal).
export function finish(x, y, line) {
  const spot = nearOpen(x, y, 1, 5) || [x, y];
  openExits(spot[0], spot[1]);
  rewardChest(spot[0], spot[1]);
  emit('sfx', 'levelup');
  if (line) notify(line);
  changed();
}
