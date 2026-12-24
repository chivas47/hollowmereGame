// 97c: the crypt key in three pieces, the north tomb, and the chapel catacombs (systems/catacombs.js).
// Nuno (November 2026): "the west is too easy to get the key; the mausoleum is just one room to get the sword, it
// should be a map with a lot of zones and difficult challenges; the other mausoleum should open without a key."
//   The key: three pieces. One in the chest at the heart of the Briarwild (203, data/briarwild.js; it was in the
//   Tangle); one under Gloamwood's mossy stone, which gives only after dark and is guarded by the dead; one on a bier
//   at the back of the north tomb. Corvin at the Anvil puts the three back together.
// Roadmap 204 (Nuno, December 2026: "the crypts should feel like real crypts", "intricate, complex"): both places built
// again, on paper first as a burial place, then as a dungeon. Their look is data/caveMood.js catacomb: coursed stone, the
// dead in niches cut into every wall (render/crypts.js), dark but for candles.
//   The north tomb: a stair hall, a walk all the way round a shut chamber, three family vaults off it. A grave lamp in
//     each vault burns for BARROW.burn seconds; all three alight at once raise the chamber's gate, and the bier is in it.
//     A stair at the back of the north vault comes up in Mournfield's Founders' Court.
//   The chapel catacombs: a pillared nave you come back to, four keepers' chapels, and three wings, in any order, each
//     breaking one seal on the great gate at its head (the seals: seals() below):
//       west, the ossuary: a maze walled with bones, dark; light its four sconces
//       east, the bell vault, past a passage of spikes: pull four levers in the order the four keepers held the watch.
//         Each keeper's tomb, in a chapel, says when theirs was
//       north-east, the fallen gallery: cracked floor over a pit, which reaching the far side braces for good
//     A brazier in the nave (once lit, the chapel door brings you down to it). A hollow niche by the stair opens on the
//     drowned undercroft. Behind the great gate: the choir (its gates shut on three waves), then the Gravewarden's apse, the
//     sarcophagus, and a stair up to the Founders' Court.
//   Coffins that stand in a place of the dead (dead: [kind, x, y] on a COFFIN) burst open when you come near them.
// Stardew by role: its Skull Key chain (a key earned at the bottom of one dungeon opens the next) and the mines'
// treasure floors for the north tomb's chest. The dead are Mournfield's night kinds made tougher (TOUGH), as the
// Hollow's dangerous floors are. Our own maps, names and puzzles.
import { CRYPT, COFFIN, CHEST } from './duskmarch.js';
import { PIECE, PIECE_SIZE } from './setPieces.js';
import { WATER } from './hollow.js';
import { TILE } from './tiles.js';

// Tiles. Solid: the gate shut, sconces, levers, the plaque, the pit, the brazier, the bier, the ossuary's bone walls.
// Walkable: a raised gate, the spike plates (they hurt only while up), the cracked floor.
export const GATE = TILE.gate, GATE_OPEN = TILE.gateOpen, SCONCE = TILE.sconce, SCONCE_LIT = TILE.sconceLit, LEVER = TILE.lever, LEVER_DOWN = TILE.leverDown, PLAQUE = TILE.plaque;
export const SPIKES = TILE.spikes, CRUMBLE = TILE.crumble, PIT = TILE.pit, BRAZIER = TILE.brazier, BRAZIER_LIT = TILE.brazierLit, BIER = TILE.bier, BIER_EMPTY = TILE.bierEmpty, BONES = TILE.bones;
// 204: a coffin burst open, a grave lamp (cold, lit), the niche that is a door; and the nave's rotted runner (walkable).
export const COFFIN_OPEN = TILE.coffinOpen, LAMP = TILE.barrowLamp, LAMP_LIT = TILE.barrowLampLit, LOOSE = TILE.looseWall, RUNNER = TILE.runner;
export const CATA_WALL = [SCONCE, SCONCE_LIT, LEVER, LEVER_DOWN, PLAQUE, LOOSE];   // set into the wall (drawn over wall, not floor)

// ---- the key ----
// pieces: where each is, in the order the journal and Corvin name them.
export const PIECES = {
  tangle: { name: 'the thicket piece', where: 'the heart of the Briarwild, west of the Tangle' },
  gloam: { name: 'the moss piece', where: 'under the mossy stone in Gloamwood, after dark' },
  barrow: { name: 'the barrow piece', where: 'the bier in Mournfield\'s north tomb' },
};
export const PIECE_KEYS = Object.keys(PIECES);
// Gloamwood's mossy stone (the glade's rock, data/duskmarch.js gloamwoodGrid): only after `from`; the dead come up
// round it when you first try it, `n` of them, and it gives the piece once they are gone.
export const STONE = { map: 'gloamwood', tiles: [[8, 4], [8, 5]], from: 20 * 60, kinds: [['haunt', 2], ['rattler', 2], ['shambler', 1]], n: 5, r: 4 };

// The dead underground are tougher than Mournfield's by night (the Hollow's dangerous floors make theirs 1.5x).
export const TOUGH = { hp: 1.6, dmg: 1.25 };

// Set-pieces on a grid: list of [kind, x, y]; marks their tiles solid and returns them as map.pieces wants them.
const stand = (m, list) => list.map(([kind, x, y]) => { const [w, h] = PIECE_SIZE[kind]; fill(m, x, y, x + w - 1, y + h - 1, PIECE); return { kind, x, y, w, h }; });

// ---- the north tomb (44 x 38) ----
// door: on Mournfield, the middle of its house at the end of Vault Street (data/duskmarch.js CRYPTS[1]); stand: below it.
// up: the stair to the Founders' Court.
export const BARROW = {
  w: 44, h: 38, door: { x: 62, y: 6 }, stand: { x: 62, y: 7 }, land: { x: 21, y: 35 }, out: { x: 21, y: 36 }, up: { x: 17, y: 4 },
  chest: { x: 40, y: 17 }, bier: { x: 21, y: 16 }, gate: [[21, 22], [22, 22]],
  lamps: [[3, 17], [24, 3], [38, 15]], burn: 30,
  rooms: [
    { id: 'hall', rect: [16, 30, 27, 35], dead: [['rattler', 17, 31], ['rattler', 26, 31]] },
    { id: 'walk', rect: [10, 10, 33, 25], dead: [['rattler', 11, 25], ['shambler', 32, 25], ['rattler', 15, 10], ['haunt', 28, 10]] },
    { id: 'west', rect: [2, 15, 7, 20], dead: [['shambler', 3, 15], ['rattler', 6, 20]] },
    { id: 'north', rect: [17, 2, 26, 6], dead: [['haunt', 19, 2], ['rattler', 26, 5]] },
    { id: 'east', rect: [36, 15, 41, 20], dead: [['rattler', 36, 20], ['shambler', 41, 20]] },
    { id: 'bier', rect: [16, 15, 27, 20], dead: [['shambler', 17, 16], ['rattler', 26, 16], ['haunt', 21, 19]] },
  ],
  // Stardew by role: a treasure chest on an early mine floor (a handful of ore, coal and geodes).
  loot: { iron: 5, coal: 4, geode: 2, boneshard: 3 }, pieces: [],
};
export function barrowGrid() {
  const B = BARROW, m = blank(B.w, B.h, TILE.caveWall);
  fill(m, 16, 30, 27, 35, TILE.caveFloor); fill(m, 20, 26, 23, 29, TILE.caveFloor);
  fill(m, 10, 10, 33, 25, TILE.caveFloor); fill(m, 12, 12, 31, 23, TILE.caveWall);   // the walk round
  fill(m, 16, 15, 27, 20, TILE.caveFloor); fill(m, 21, 21, 22, 23, TILE.caveFloor);
  fill(m, 2, 15, 7, 20, TILE.caveFloor); fill(m, 8, 17, 9, 18, TILE.caveFloor);
  fill(m, 36, 15, 41, 20, TILE.caveFloor); fill(m, 34, 17, 35, 18, TILE.caveFloor);
  fill(m, 17, 2, 26, 6, TILE.caveFloor); fill(m, 21, 7, 22, 9, TILE.caveFloor);
  B.pieces = stand(m, [['pillar', 18, 33], ['pillar', 25, 33], ['effigy', 4, 17], ['effigy', 21, 4], ['effigy', 38, 18], ['candles', 19, 16], ['candles', 24, 16], ['saint', 16, 30], ['saint', 27, 30], ['saint', 10, 10], ['saint', 33, 10], ['candles', 20, 35]]);
  for (const [x, y] of [[3, 20], [7, 15], [25, 6], [27, 34], [16, 34], [36, 15], [16, 20], [27, 20], [33, 18]]) m[y][x] = COFFIN;
  for (const r of B.rooms) for (const [, x, y] of r.dead) if (r.id !== 'bier' || y !== 19) m[y][x] = COFFIN;
  for (const [x, y] of B.lamps) m[y][x] = LAMP;
  for (const [x, y] of B.gate) m[y][x] = GATE;
  m[B.chest.y][B.chest.x] = CHEST; m[B.bier.y][B.bier.x] = BIER;
  m[B.out.y][B.out.x] = TILE.exit; m[B.up.y][B.up.x] = TILE.exit;
  return m;
}

// ---- the chapel catacombs (84 x 80) ----
// land: where the chapel door brings you; out: its exit; up: the stair behind the warden; camp: where the door brings
// you once the brazier burns. zones: [x0, y0, x1, y1] inclusive; dead: [kind, x, y] met each visit: one on a coffin
// bursts out of it as you come near, the rest rise as you walk in.
// DARK (systems/catacombs.js, through the lighting engine): over all of both crypts, lifted by you, candles and lit
// things. The ossuary's own is deeper, and lifted round each lit sconce (r tiles, its flame's size waving by wobble).
export const DARK = { rgb: '5,6,12', alpha: 0.86, you: { r: 7, cut: 0.94 }, candles: { r: 5.5, cut: 0.9 }, niche: { r: 2.2, cut: 0.6 }, lamp: { r: 5, cut: 1 }, brazier: { r: 9, cut: 1 }, stair: { r: 5, cut: 0.8 } };
export const OSSUARY_DARK = { rgb: '6,5,12', alpha: 0.35, sconce: { r: 5, wobble: 0.05, glow: { rgb: '255,170,80', a: 0.32, r: 0.7 } } };
export const CATA = {
  w: 84, h: 80, land: { x: 41, y: 75 }, out: { x: 41, y: 76 }, up: { x: 54, y: 9 }, camp: { x: 42, y: 51 },
  zones: [
    { id: 'entry', name: 'the stair hall', rect: [36, 68, 47, 75], dead: [['rattler', 37, 69], ['shambler', 46, 69], ['rattler', 46, 73]] },
    { id: 'nave', name: 'the nave', rect: [28, 36, 55, 63], dead: [['rattler', 28, 61], ['shambler', 55, 61], ['rattler', 28, 47], ['haunt', 42, 42], ['shambler', 55, 47], ['rattler', 28, 39]] },
    { id: 'ossuary', name: 'the ossuary', rect: [2, 38, 18, 60], dead: [['haunt', 5, 42], ['rattler', 12, 45], ['haunt', 6, 53], ['rattler', 14, 57], ['shambler', 3, 59]] },
    { id: 'spikes', name: 'the spiked way', rect: [57, 49, 68, 51], dead: [] },
    { id: 'levers', name: 'the bell vault', rect: [69, 43, 81, 57], dead: [['shambler', 70, 56], ['rattler', 80, 56]] },
    { id: 'gallery', name: 'the fallen gallery', rect: [57, 19, 81, 38], dead: [['haunt', 74, 28], ['haunt', 71, 20]] },
    { id: 'undercroft', name: 'the drowned undercroft', rect: [4, 65, 30, 77], dead: [['haunt', 22, 67], ['shambler', 17, 71], ['haunt', 10, 75], ['shambler', 7, 67]] },
    { id: 'sealed', name: 'the choir', rect: [33, 20, 50, 30], dead: [] },
    { id: 'warden', name: "the warden's apse", rect: [34, 4, 49, 14], dead: [] },
  ],
  // The keepers' chapels off the nave: rect, the tomb you read, and what it says. order (by carving) is the watches'.
  keepers: [
    { mark: 'bell', rect: [20, 54, 25, 59], tomb: [22, 56], text: 'A stone man with a rope in his hands, and a BELL carved at his feet. "Brother Aldous. He held the first watch, and woke the rest to theirs."' },
    { mark: 'crow', rect: [58, 41, 63, 45], tomb: [60, 43], text: 'A stone woman, hooded, a CROW at her shoulder. "Sister Wenna. She came when the tolling stopped, and left before the dead of night."' },
    { mark: 'owl', rect: [20, 41, 25, 45], tomb: [22, 43], text: 'A stone man with his eyes open, an OWL on his breast. "Brother Osric. When the crow had flown he took her place, in the hour when nothing else is awake."' },
    { mark: 'key', rect: [58, 54, 63, 59], tomb: [60, 56], text: 'A stone woman, one hand shut on a KEY. "Mother Sabeth. Until she had locked the last door at dawn, no other keeper slept."' },
  ],
  // the levers, west to east, each under a carving; the plaque says whose they are.
  levers: [{ x: 70, y: 42, mark: 'owl' }, { x: 73, y: 42, mark: 'key' }, { x: 77, y: 42, mark: 'bell' }, { x: 80, y: 42, mark: 'crow' }],
  order: ['bell', 'crow', 'owl', 'key'],
  plaque: { x: 75, y: 42 },
  verse: 'Cut into the bronze: "Four keepers, four watches, one night. As they stood, so pull. They lie off the nave, each in a chapel of their own, and will tell you their hour if you read them."',
  wrong: 2,   // the dead that rise when the levers are pulled out of order
  brazier: { x: 42, y: 49 },
  // spike plates rise in a wave from west to east: up while (time - x * lag) mod every < up. dmg: a hit's damage.
  spikes: { rect: [58, 49, 66, 51], every: 2.0, up: 0.8, lag: 0.15, dmg: 14 },
  // cracked floor falls `fall` s after you step on it; a fall costs `dmg` and puts you back at `back`.
  gallery: { fall: 0.45, dmg: 12, back: { x: 65, y: 37 }, end: [64, 20, 71, 22] },
  // three waves; each [kind, x, y]. The choir's gates shut until the last falls.
  waves: [
    [['rattler', 35, 22], ['rattler', 48, 22], ['rattler', 41, 21]],
    [['rattler', 35, 29], ['rattler', 48, 29], ['shambler', 36, 25], ['shambler', 47, 25]],
    [['shambler', 35, 22], ['shambler', 48, 29], ['haunt', 41, 21], ['haunt', 42, 29], ['rattler', 34, 25], ['rattler', 49, 25]],
  ],
  // The apse's guardian and where it rises. v347: its stats, calls and rage are its own creature entry
  // (data/monsters.js MONSTERS.gravewarden boss).
  boss: { kind: 'gravewarden', x: 41, y: 8 },
  sarcophagus: { x: 41, y: 5 },
  blade: 'gravewarden',
  // The niche in the stair hall's west wall with nobody in it; what lies past it, once. Stardew by role: a treasure room
  // in its mines (ore, coal and geodes).
  loose: { x: 35, y: 71 }, hoard: { x: 6, y: 71 }, loot: { gold: 4, iron: 4, coal: 5, geode: 3 },
  pieces: [],
};
// Gates: the tiles of each, and the step that raises it (systems/catacombs.js setPieces()).
export const GATES = {
  sealedIn: [[40, 33], [41, 33], [42, 33], [43, 33]],   // the great gate: all three seals broken; shut again while the waves come
  sealedOut: [[40, 17], [41, 17], [42, 17], [43, 17]],  // the choir's way on: shut until its waves are beaten, and while the warden lives once you are in
  back: [[51, 9], [51, 10]],                            // the apse's stair up: once the warden falls
};
// The great gate's three seals, by what breaks each: [zone, broken?] from the saved steps (dusk.cata).
export const seals = (c) => [['ossuary', c.sconces.length >= SCONCES.length], ['levers', !!c.levers], ['gallery', !!c.gallery]];

// A small seeded random (mulberry32), so the ossuary is the same in every game.
function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const blank = (w, h, t) => Array.from({ length: h }, () => Array(w).fill(t));
const fill = (m, x0, y0, x1, y1, t) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (m[y]?.[x] !== undefined) m[y][x] = t; };

// The ossuary: a maze of two-wide ways between walls of stacked bones, cells (i, j) at (2 + 3i, 2 + 3j), 6 x 8 of
// them. In from the nave on its east side (cell 5, 4). Its four sconces sit in the wall at the end of four dead ends
// far apart, the farthest from the way in first.
export const OSSUARY = { ox: 2, oy: 38, cw: 6, ch: 8, seed: 9713, braid: 0.15, in: [5, 4] };
export const SCONCES = [];   // [x, y] of each, filled by ossuary()
function ossuary(m) {
  const { ox, oy, cw, ch, seed, braid } = OSSUARY, R = seeded(seed), at = (i, j) => [ox + i * 3, oy + j * 3];
  fill(m, ox, oy, ox + cw * 3 - 2, oy + ch * 3 - 2, BONES);
  const links = new Map(), key = (i, j) => `${i},${j}`;
  const link = (a, b) => { (links.get(a) || links.set(a, new Set()).get(a)).add(b); (links.get(b) || links.set(b, new Set()).get(b)).add(a); };
  const carve = (i, j, ni, nj) => {
    const [x, y] = at(i, j);
    if (ni > i) fill(m, x + 2, y, x + 2, y + 1, TILE.caveFloor); if (ni < i) fill(m, x - 1, y, x - 1, y + 1, TILE.caveFloor);
    if (nj > j) fill(m, x, y + 2, x + 1, y + 2, TILE.caveFloor); if (nj < j) fill(m, x, y - 1, x + 1, y - 1, TILE.caveFloor);
    link(key(i, j), key(ni, nj));
  };
  const nbrs = (i, j) => [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < cw && b < ch);
  const seen = new Set([key(...OSSUARY.in)]), stack = [OSSUARY.in];
  while (stack.length) {
    const [i, j] = stack[stack.length - 1], [x, y] = at(i, j);
    fill(m, x, y, x + 1, y + 1, TILE.caveFloor);
    const next = nbrs(i, j).filter(([a, b]) => !seen.has(key(a, b)));
    if (!next.length) { stack.pop(); continue; }
    const [ni, nj] = next[Math.floor(R() * next.length)];
    carve(i, j, ni, nj); seen.add(key(ni, nj)); stack.push([ni, nj]);
  }
  // a few dead ends opened into loops, so a lost farmer can circle
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    if ((links.get(key(i, j))?.size || 0) > 1 || R() > braid) continue;
    const others = nbrs(i, j).filter(([a, b]) => !links.get(key(i, j))?.has(key(a, b)));
    if (others.length) { const [a, b] = others[Math.floor(R() * others.length)]; carve(i, j, a, b); }
  }
  // the sconces: dead ends by walking distance from the way in, farthest first, at least 6 apart
  const dist = new Map([[key(...OSSUARY.in), 0]]), todo = [OSSUARY.in];
  for (let n = 0; n < todo.length; n++) {
    const [i, j] = todo[n];
    for (const k of links.get(key(i, j)) || []) if (!dist.has(k)) { dist.set(k, dist.get(key(i, j)) + 1); todo.push(k.split(',').map(Number)); }
  }
  const ends = [...dist].filter(([k]) => links.get(k).size === 1 && k !== key(...OSSUARY.in)).sort((a, b) => b[1] - a[1]).map(([k]) => k.split(',').map(Number));
  const picked = [];
  for (const c of ends) if (picked.length < 4 && picked.every((p) => Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]) >= 3)) picked.push(c);
  for (const c of ends) if (picked.length < 4 && !picked.includes(c)) picked.push(c);
  SCONCES.length = 0;
  for (const [i, j] of picked) {
    const [x, y] = at(i, j), lk = links.get(key(i, j));
    // the wall on a closed side: north first, then west, east, south
    const side = [[i, j - 1, x, y - 1], [i - 1, j, x - 1, y], [i + 1, j, x + 2, y], [i, j + 1, x, y + 2]].find(([a, b]) => !lk.has(key(a, b)));
    const [, , sx, sy] = side;
    m[sy][sx] = SCONCE; SCONCES.push([sx, sy]);
  }
}

export function cataGrid() {
  const C = CATA, m = blank(C.w, C.h, TILE.caveWall), Z = Object.fromEntries(C.zones.map((z) => [z.id, z.rect])), mirror = (list) => list.flatMap(([k, x, y]) => [[k, x, y], [k, 83 - x - PIECE_SIZE[k][0] + 1, y]]);
  const coffins = (list) => { for (const [x, y] of list) m[y][x] = COFFIN; };
  // the stair hall, and the way up into the nave
  fill(m, ...Z.entry, TILE.caveFloor); fill(m, 40, 64, 43, 67, TILE.caveFloor); m[C.out.y][C.out.x] = TILE.exit;
  coffins([[37, 73], [37, 71], [46, 71]]);
  // the nave: a runner up its middle to the great gate, chapels and wings off its aisles
  fill(m, ...Z.nave, TILE.caveFloor); fill(m, 41, 36, 42, 67, RUNNER); fill(m, 40, 31, 43, 35, TILE.caveFloor); fill(m, 41, 31, 42, 35, RUNNER);
  m[C.brazier.y][C.brazier.x] = BRAZIER; fill(m, 40, 48, 43, 48, RUNNER); fill(m, 40, 50, 43, 50, RUNNER); fill(m, 40, 49, 41, 49, RUNNER); m[49][43] = RUNNER;
  for (const k of C.keepers) { fill(m, ...k.rect, TILE.caveFloor); const y = k.rect[1] + 2; if (k.rect[0] < 40) fill(m, 26, y, 27, y + 1, TILE.caveFloor); else fill(m, 56, y, 57, y + 1, TILE.caveFloor); }
  coffins([[28, 43], [55, 43], [28, 58], [55, 58], [55, 40], [20, 59], [25, 59], [63, 59], [20, 41], [63, 41]]);
  // west, the ossuary
  ossuary(m); fill(m, 19, 50, 27, 51, TILE.caveFloor); coffins([[21, 50], [24, 50]]);
  // east, the spiked way and the bell vault
  fill(m, 56, 49, 68, 51, TILE.caveFloor); fill(m, ...C.spikes.rect, SPIKES); fill(m, ...Z.levers, TILE.caveFloor);
  for (const l of C.levers) m[l.y][l.x] = LEVER;
  m[C.plaque.y][C.plaque.x] = PLAQUE; coffins([[69, 45], [81, 45], [81, 51]]);
  // north-east, the gallery: a pit, a winding way of cracked floor over it, stones to rest on at the bends, false turns; the
  // reliquary on its far side
  fill(m, 56, 37, 66, 38, TILE.caveFloor); fill(m, 64, 19, 81, 38, PIT); fill(m, 64, 37, 66, 38, TILE.caveFloor);
  const way = (x0, y0, x1, y1) => fill(m, Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1) + 1, Math.max(y0, y1) + 1, CRUMBLE);
  way(67, 37, 77, 37); way(77, 37, 77, 31); way(77, 31, 69, 31); way(69, 31, 69, 25); way(69, 25, 78, 25); way(78, 25, 78, 21); way(78, 21, 72, 21);
  way(72, 31, 72, 34); way(69, 28, 65, 28); way(65, 28, 65, 25); way(74, 25, 74, 28);   // ways that end over the pit
  for (const [x, y] of [[77, 31], [69, 31], [69, 25], [78, 25]]) fill(m, x, y, x + 1, y + 1, TILE.caveFloor);
  fill(m, ...C.gallery.end, TILE.caveFloor); fill(m, 57, 19, 63, 23, TILE.caveFloor); coffins([[57, 23], [63, 23]]);
  // the great gate, the choir, the way on, the warden's apse and its stair
  fill(m, ...Z.sealed, TILE.caveFloor); fill(m, 40, 15, 43, 19, TILE.caveFloor); fill(m, 41, 15, 42, 30, RUNNER); fill(m, ...Z.warden, TILE.caveFloor);
  for (const [x, y] of [[34, 4], [35, 4], [34, 5], [49, 4], [48, 4], [49, 5], [34, 14], [49, 14]]) m[y][x] = TILE.caveWall;   // a rounded end
  fill(m, 50, 9, 53, 10, TILE.caveFloor); m[C.up.y][C.up.x] = TILE.exit;
  fill(m, 41, 11, 42, 14, RUNNER); m[C.sarcophagus.y][C.sarcophagus.x] = TILE.sarcophagus;   // data/duskmarch.js SARCOPHAGUS
  coffins([[36, 12], [47, 12], [35, 9], [48, 7], [33, 20], [50, 20], [33, 30], [50, 30]]);
  // the undercroft: a flooded vault behind the loose niche, a causeway over black water, two ways that end in it
  fill(m, 31, 71, 34, 71, TILE.caveFloor); fill(m, ...Z.undercroft, WATER); fill(m, 27, 69, 30, 73, TILE.caveFloor);
  for (const r of [[21, 71, 26, 71], [21, 67, 22, 71], [16, 67, 22, 67], [16, 67, 17, 74], [10, 74, 17, 75], [10, 70, 11, 75], [5, 70, 11, 72], [19, 71, 20, 76], [10, 66, 16, 67], [6, 66, 10, 67]]) fill(m, ...r, TILE.caveFloor);
  m[C.loose.y][C.loose.x] = LOOSE; m[C.hoard.y][C.hoard.x] = CHEST;
  for (const g of Object.values(GATES)) for (const [x, y] of g) m[y][x] = GATE;
  // the dead who lie in coffins (the rest rise where they are listed)
  for (const z of C.zones) if (['entry', 'nave', 'levers'].includes(z.id)) for (const [kind, x, y] of z.dead) if (kind !== 'haunt') m[y][x] = COFFIN;
  C.pieces = stand(m, [
    ...mirror([...[38, 42, 46, 54, 58, 62].map((y) => ['pillar', 34, y]), ['effigy', 36, 40], ['effigy', 36, 56], ['candles', 39, 37], ['candles', 38, 47], ['candles', 38, 52], ['saint', 30, 36],
      ['pillar', 36, 23], ['pillar', 36, 27], ['candles', 39, 20], ['saint', 38, 4], ['candles', 39, 6], ['pillar', 37, 10], ['pillar', 39, 70], ['candles', 38, 68]]),
    ...C.keepers.flatMap(({ tomb: [x, y], rect: [x0, y0] }) => [['effigy', x, y], ['candles', x0 + 2, y0]]),
    ['pillar', 72, 47], ['pillar', 78, 47], ['pillar', 72, 53], ['pillar', 78, 53], ['bell', 74, 49], ['candles', 71, 43], ['candles', 78, 43], ['altar', 59, 19], ['candles', 58, 19], ['candles', 62, 19], ['saint', 57, 21],
    ['pillar', 28, 69], ['pillar', 28, 73], ['candles', 30, 73], ['saint', 5, 72], ['candles', 8, 70], ['candles', 26, 50], ['candles', 65, 38],
  ]);
  return m;
}
export const cataZone = (x, y) => CATA.zones.find(({ rect: [x0, y0, x1, y1] }) => x >= x0 && x <= x1 && y >= y0 && y <= y1)?.id || null;
export const barrowRoom = (x, y) => BARROW.rooms.find(({ rect: [x0, y0, x1, y1] }) => x >= x0 && x <= x1 && y >= y0 && y <= y1)?.id || null;
export const spikeUp = (x, t) => { const s = CATA.spikes; return ((t - x * s.lag) % s.every + s.every) % s.every < s.up; };

// The crypt door on Mournfield is data/duskmarch.js CRYPT.door; it now brings you to CATA.land.
export { CRYPT };
