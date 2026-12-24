// v303: the Duskmarch, the wild country west of the village and the town. Three maps joined to each other more
// than once, so a walk can loop back on itself and it is easy to lose your way:
//   Gloamwood (48 x 32): old woods west of the village, winding ways through trees and thick weeds.
//   The Tangle (40 x 32): a deeper thicket of narrow, twisting ways and dead ends, west of Gloamwood.
//   Mournfield (76 x 60; 48 x 32 until 204): the valley's old graveyard, west of the town: data/mournfield.js.
// The woods are carved as a maze with loops (a fixed seed, the same in every game), roughened so they read as
// forest, then choked with weeds (WEED) you cut with the sword, which grow back each morning (systems/duskmarch.js).
// By day the woods have their own creatures; after dark the dead rise in Mournfield.
// Sketch (columns west to east):
// Roadmap 203: and west of the Tangle the Briarwild (72 x 56), a zone of its own: data/briarwild.js.
//   [ Mournfield ]=====> Town (west edge, row 8)
//     |S 10   |S 36
//   [ Tangle ]==2==[ Gloamwood ]==2==> Village (west edge, rows 4 and 20)
// Stardew by role: its Secret Woods and the Wilderness farm's night monsters; their maps are not copied.

import { TILE } from './tiles.js';
export const WEED = TILE.weeds;                   // thick weeds: solid until cut
export const HEADSTONE = TILE.headstone, CRYPT_ROOF = TILE.cryptRoof, CRYPT_FRONT = TILE.cryptFront, RAILING = TILE.railing, DEADTREE = TILE.deadTree;
// v303 (roadmap 97a): the key chain's tiles. 97c: the Tangle's chest holds one of three pieces of the crypt key
// (data/catacombs.js); the chapel crypt behind the door is a dungeon of six zones, the blade at its end.
export const CHEST = TILE.oldChest, CHEST_OPEN = TILE.oldChestOpen, CRYPT_DOOR = TILE.cryptDoor, CRYPT_DOOR_OPEN = TILE.cryptDoorOpen, COFFIN = TILE.coffin, SARCOPHAGUS = TILE.sarcophagus, SARCOPHAGUS_OPEN = TILE.sarcophagusOpen;
export const DUSK_SIZE = { gloamwood: { w: 48, h: 32 }, tangle: { w: 40, h: 32 }, mournfield: { w: 76, h: 60 }, briarwild: { w: 72, h: 56 } };
export const DUSK_MAPS = Object.keys(DUSK_SIZE);

// Exits: [x, y] on this map -> [map, x, y] where you land (beside that map's matching exit), dir you face.
export const DUSK_EXITS = {
  gloamwood: [
    { at: [47, 4], to: 'village', x: 1, y: 4, dir: 'right' },
    { at: [47, 20], to: 'village', x: 1, y: 20, dir: 'right' },
    { at: [0, 8], to: 'tangle', x: 38, y: 8, dir: 'left' },
    { at: [0, 24], to: 'tangle', x: 38, y: 24, dir: 'left' },
    { at: [24, 0], to: 'mournfield', x: 52, y: 58, dir: 'up' },
  ],
  tangle: [
    { at: [39, 8], to: 'gloamwood', x: 1, y: 8, dir: 'right' },
    { at: [39, 24], to: 'gloamwood', x: 1, y: 24, dir: 'right' },
    { at: [20, 0], to: 'mournfield', x: 16, y: 58, dir: 'up' },
    { at: [0, 23], to: 'briarwild', x: 70, y: 28, dir: 'left' },   // 203
  ],
  briarwild: [{ at: [71, 28], to: 'tangle', x: 1, y: 23, dir: 'right' }],
  mournfield: [
    { at: [75, 30], to: 'town', x: 1, y: 8, dir: 'right' },
    { at: [16, 59], to: 'tangle', x: 20, y: 1, dir: 'down' },
    { at: [52, 59], to: 'gloamwood', x: 24, y: 1, dir: 'down' },
    { at: [7, 5], to: 'barrow', x: 18, y: 4, dir: 'right' },     // 204: the Founders' Court's two stairs down
    { at: [24, 18], to: 'crypt', x: 53, y: 9, dir: 'left' },
  ],
};
// The other side of each join: the village's and the town's new west exits.
export const DUSK_WAYS_IN = {
  village: [{ at: [0, 4], to: 'gloamwood', x: 46, y: 4, dir: 'left' }, { at: [0, 20], to: 'gloamwood', x: 46, y: 20, dir: 'left' }],
  town: [{ at: [0, 8], to: 'mournfield', x: 74, y: 30, dir: 'left' }],
};

// A small seeded random (mulberry32), so the woods are the same in every game and every load.
function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const blank = (w, h, t) => Array.from({ length: h }, () => Array(w).fill(t));
const fill = (m, x0, y0, x1, y1, t) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (m[y]?.[x] !== undefined) m[y][x] = t; };
const inner = (m, x, y) => x > 0 && y > 0 && y < m.length - 1 && x < m[0].length - 1;

// Woods: a maze of `cell`-wide ways between one-tile walls of trees, with `braid` of its dead ends opened into
// loops and `rough` of the remaining wall tiles knocked out (only ever opening, so every way stays joined).
export function woods(w, h, { seed, cell, braid, rough }) {
  const R = seeded(seed), m = blank(w, h, TILE.tree), step = cell + 1;
  const cw = Math.floor((w - 1) / step), ch = Math.floor((h - 1) / step);
  const at = (i, j) => [1 + i * step, 1 + j * step];
  const open = new Set(), links = new Map();
  const link = (a, b) => { (links.get(a) || links.set(a, new Set()).get(a)).add(b); (links.get(b) || links.set(b, new Set()).get(b)).add(a); };
  const carveLink = (i, j, ni, nj) => {
    const [x, y] = at(i, j);
    if (ni > i) fill(m, x + cell, y, x + cell, y + cell - 1, TILE.grass);
    if (ni < i) fill(m, x - 1, y, x - 1, y + cell - 1, TILE.grass);
    if (nj > j) fill(m, x, y + cell, x + cell - 1, y + cell, TILE.grass);
    if (nj < j) fill(m, x, y - 1, x + cell - 1, y - 1, TILE.grass);
    link(`${i},${j}`, `${ni},${nj}`);
  };
  const nbrs = (i, j) => [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < cw && b < ch);
  const stack = [[Math.floor(R() * cw), Math.floor(R() * ch)]];
  open.add(stack[0].join());
  while (stack.length) {
    const [i, j] = stack[stack.length - 1], [x, y] = at(i, j);
    fill(m, x, y, x + cell - 1, y + cell - 1, TILE.grass);
    const next = nbrs(i, j).filter(([a, b]) => !open.has(`${a},${b}`));
    if (!next.length) { stack.pop(); continue; }
    const [ni, nj] = next[Math.floor(R() * next.length)];
    carveLink(i, j, ni, nj); open.add(`${ni},${nj}`); stack.push([ni, nj]);
  }
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    if ((links.get(`${i},${j}`)?.size || 0) > 1 || R() > braid) continue;
    const others = nbrs(i, j).filter(([a, b]) => !links.get(`${i},${j}`)?.has(`${a},${b}`));
    if (others.length) { const [a, b] = others[Math.floor(R() * others.length)]; carveLink(i, j, a, b); }
  }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (m[y][x] !== TILE.tree || R() > rough) continue;
    const ns = [m[y][x - 1], m[y][x + 1], m[y - 1][x], m[y + 1][x]].filter((t) => t === TILE.grass).length;
    if (ns >= 2) m[y][x] = TILE.grass;   // a gap between two ways, never a lone hole in the trees
  }
  return { m, R };
}

// A way in from a map edge: path tiles from the edge inward until they meet open ground.
export function trail(m, [x, y]) {
  const w = m[0].length, h = m.length, dx = x === 0 ? 1 : x === w - 1 ? -1 : 0, dy = y === 0 ? 1 : y === h - 1 ? -1 : 0;
  m[y][x] = TILE.exit;
  let cx = x + dx, cy = y + dy, n = 0;
  while (inner(m, cx, cy) && (n < 3 || m[cy][cx] !== TILE.grass)) { m[cy][cx] = TILE.path; cx += dx; cy += dy; n++; }
}
// Clear ground round each way in, so you never land facing a wall of weeds.
export const clearRound = (m, exits, r = 2) => exits.forEach(({ at: [x, y] }) => {
  for (let j = y - r; j <= y + r; j++) for (let i = x - r; i <= x + r; i++) if (inner(m, i, j) && m[j][i] === WEED) m[j][i] = TILE.grass;
});
export function weeds(m, R, share, keep = () => false) {
  for (let y = 1; y < m.length - 1; y++) for (let x = 1; x < m[0].length - 1; x++) if (m[y][x] === TILE.grass && !keep(x, y) && R() < share) m[y][x] = WEED;
}
const glade = (m, x0, y0, x1, y1) => fill(m, x0, y0, x1, y1, TILE.grass);

export function gloamwoodGrid() {
  const { w, h } = DUSK_SIZE.gloamwood, { m, R } = woods(w, h, { seed: 3031, cell: 2, braid: 0.5, rough: 0.14 });
  glade(m, 20, 13, 27, 18); fill(m, 22, 15, 25, 16, TILE.water);   // the still pool at its heart
  glade(m, 6, 3, 10, 6); fill(m, 8, 4, 8, 5, TILE.rock);          // a mossy stone in a clearing to the north-west
  glade(m, 37, 25, 41, 28);                                  // a quiet glade near the south road
  for (const e of DUSK_EXITS.gloamwood) trail(m, e.at);
  weeds(m, R, 0.2, (x, y) => (x >= 19 && x <= 28 && y >= 12 && y <= 19));
  clearRound(m, DUSK_EXITS.gloamwood);
  return m;
}

export function tangleGrid() {
  const { w, h } = DUSK_SIZE.tangle, { m, R } = woods(w, h, { seed: 7717, cell: 1, braid: 0.12, rough: 0.05 });
  glade(m, 8, 13, 13, 17); m[15][10] = TILE.rock;   // a ring of old ground round a single stone, deep in the thicket
  glade(m, 27, 3, 30, 5);
  const west = DUSK_EXITS.tangle.filter((e) => e.to === 'briarwild'), old = DUSK_EXITS.tangle.filter((e) => !west.includes(e));
  for (const e of old) trail(m, e.at);
  weeds(m, R, 0.3);
  for (const e of west) trail(m, e.at);   // 203: after the rest, so the thicket and its chest stay where they were
  clearRound(m, DUSK_EXITS.tangle);
  const [x, y] = deepest(m, old.map((e) => e.at));
  m[y][x] = CHEST_OPEN; Object.assign(CRYPT.chest, { x, y });
  return m;
}

// The dead end farthest on foot (weeds count as open) from every way in: where the old chest lies (203: broken open, its
// key piece dragged off west into the Briarwild).
function deepest(m, starts) {
  const open = (x, y) => inner(m, x, y) && (m[y][x] === TILE.grass || m[y][x] === TILE.path || m[y][x] === WEED);
  const dist = new Map(), todo = [];
  for (const [x, y] of starts) for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (open(a, b)) { dist.set(`${a},${b}`, 0); todo.push([a, b]); }
  for (let i = 0; i < todo.length; i++) {
    const [x, y] = todo[i], d = dist.get(`${x},${y}`);
    for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (open(a, b) && !dist.has(`${a},${b}`)) { dist.set(`${a},${b}`, d + 1); todo.push([a, b]); }
  }
  let best = null, far = -1;
  for (const [k, d] of dist) {
    const [x, y] = k.split(',').map(Number), ways = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => open(a, b)).length;
    if (ways === 1 && d > far) { far = d; best = [x, y]; }
  }
  return best;
}

// The chapel crypt's door on Mournfield (stand: below it) and the Tangle chest's tile (set by tangleGrid). 97c: the
// catacombs behind the door, the north tomb and the key's three pieces are in data/catacombs.js.
export const CRYPT = { door: { x: 35, y: 25 }, stand: { x: 35, y: 26 }, chest: { x: 0, y: 0 } };

// Mournfield's crypts [x, y of the roof's left end, width]: the chapel crypt first. render/tiles.js picks each roof and
// front tile's piece (an end, the middle, the centre with its cross) from these.
// 204: then the north tomb, then Vault Street's other houses.
export const CRYPTS = [[34, 24, 4], [61, 5, 3], [48, 5, 3], [55, 5, 4], [66, 5, 3], [48, 10, 4], [55, 10, 3], [61, 10, 4], [67, 10, 3], [48, 15, 3], [55, 15, 4], [61, 15, 3], [65, 15, 3], [48, 20, 3], [56, 20, 3], [61, 20, 4], [67, 20, 3]];
export function cryptPart(x, y) {
  const c = CRYPTS.find(([cx, cy, w]) => (y === cy || y === cy + 1) && x >= cx && x < cx + w);
  if (!c) return 'M';
  const [cx, , w] = c;
  return x === cx ? 'L' : x === cx + w - 1 ? 'R' : x === cx + Math.floor(w / 2) ? 'C' : 'M';
}
// The woods' and graveyard's creatures (data/monsters.js MONSTERS, zone duskmarch). day: out at any hour, made each time you
// come in (Zelda's way: they are back when you return); night: from NIGHT.from in Mournfield, a few at first and
// more rising every NIGHT.every game minutes up to NIGHT.max. Counts are bodies (a swarm's pack counts each).
export const DUSK_CREATURES = {
  gloamwood: { day: [['bristle', 2], ['wasp', 1], ['stump', 2]], n: [4, 6] },
  tangle: { day: [['bristle', 1], ['wasp', 2], ['stump', 3]], n: [5, 7] },
};
export const NIGHT = { map: 'mournfield', from: 20 * 60, every: 30, first: [6, 8], rise: [2, 3], max: 18, kinds: [['rattler', 3], ['shambler', 2], ['haunt', 2]] };

// Weeds: what a cut clump gives (Stardew's weeds: fiber about half the time, mixed seeds now and then), and a
// small chance of a little health back (the heart under the grass), foraging XP as farm weeds give.
export const WEED_DROPS = { fiber: 0.5, mixed: 0.03, heal: 0.06, healHp: 5, xp: 1 };

// 97b: the mood drawn over each map's ground (render/dusk.js). wash: a colour over the whole map; mist: banks after
// `from` (game minutes), fading in over `fade` minutes, drifting at `speed` px a second; flecks: light through the
// canopy until `until`.
export const MOOD = {
  // 204: drain (how much of the ground's colour is taken out) and tint (what is left is multiplied by), so it reads as
  // dead ground at noon; mist.day: how much of the mist lies there before dusk.
  mournfield: { drain: 0.5, tint: 'rgb(200,197,212)', wash: 'rgba(40,40,66,0.12)', mist: { from: 18 * 60, fade: 90, banks: 34, alpha: 0.2, speed: 4, day: 0.5 } },
  tangle: { wash: 'rgba(8,34,18,0.16)', flecks: { n: 30, alpha: 0.22, until: 18 * 60 } },
  gloamwood: { wash: 'rgba(8,34,18,0.07)', flecks: { n: 22, alpha: 0.18, until: 18 * 60 } },
  briarwild: { wash: 'rgba(6,26,20,0.24)', mist: { from: 17 * 60, fade: 120, banks: 22, alpha: 0.2, speed: 3 }, flecks: { n: 34, alpha: 0.18, until: 17 * 60 } },   // 203
};

// Signs at the ways in, and few inside on purpose.
export const DUSK_SIGNS = {
  village: [{ x: 1, y: 5, kind: 'post', dir: 'left', text: 'West: Gloamwood. Keep to the trail; the woods turn you round.' }],
  town: [{ x: 2, y: 9, kind: 'post', dir: 'left', text: 'West: Mournfield, the old burial ground. Gates shut at dusk, for your sake.' }],
  gloamwood: [{ x: 44, y: 5, kind: 'post', dir: 'right', text: 'East: Hollowmere Village.' }],
  tangle: [{ x: 1, y: 22, kind: 'post', dir: 'left', text: 'West: the Briarwild. Someone has scratched under it: it dragged the chest in there.' }],   // 203
  briarwild: [{ x: 68, y: 27, kind: 'post', dir: 'right', text: 'East: the Tangle, and the way home.' },
    { x: 62, y: 29, kind: 'notice', text: 'A woodcutter\'s board: "The briar at the heart will not take an axe. It drinks from three roots. North, where the wasps are. South, over the black water: do not stand still. West, in a wood that turns you round; I lost the stone that tells the way, up in the north-west corner. Cut all three and it dies. Something big sleeps behind it."' }],
  mournfield: [{ x: 73, y: 29, kind: 'post', dir: 'right', text: 'East: Hollowmere Town.' }, { x: 71, y: 32, kind: 'notice', text: 'MOURNFIELD. West, the chapel. North, Vault Street and the open tomb at its end. South, the Rows. The Founders\' Court is bolted from within, and none living hold the bolt. Be gone by dark.' },
    { x: 51, y: 28, kind: 'post', dir: 'up', text: 'North: Vault Street. The families like their privacy; the lanes go round.' }, { x: 14, y: 22, kind: 'notice', text: 'The Founders\' Court. A line has been added in chalk: "There are stairs under it. I have heard them."' }],
};
