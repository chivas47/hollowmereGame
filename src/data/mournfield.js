// Roadmap 204: Mournfield, the valley's old burial ground, a zone of its own (systems/graveyard.js, render/graveyard.js).
// Nuno (December 2026): "the cemetery and the crypts should be a unique zone, I want an intricate, complex area, with
// unique atmosphere; the crypts should feel like real crypts." It was a lawn with stones on a grid.
//   Six wards grown round a ruined chapel, each buried in its own way:
//     the chapel (middle): roofless, its floor broken up; the crypt door stands in its nave
//     Vault Street (north-east): the rich in mausolea, lanes railed into a zigzag; the north tomb is at its far end
//     the Rows (south-east): the town's dead, close together, a mound before each stone
//     the Paupers' field (north): bare crosses and mounds
//     the Sunken Plot (south-west): graves the water took, open pits, weeds; the road from the Tangle runs through it
//     the Founders' Court (north-west): walled all round, its gate bolted inside. The only ways in are underground:
//       the stair at the back of the north tomb, and the one behind the Gravewarden.
//   In the court four stone mourners turn when pushed. Four graves, one in each of four wards, each with a candle that
//   never goes out, say where each looked. Turned right, they open the founders' tomb.
// Stardew by role: its Secret Woods (somewhere out of the way) and a mine treasure floor for the tomb.
// Sketch (76 x 60):
//   [Founders' Court] [Paupers' field] [ Vault Street ]
//                     [    chapel    ]====avenue======== the town
//   [  Sunken Plot  ]                  [   the Rows   ]
//        | the Tangle                       | Gloamwood
import { DUSK_SIZE, DUSK_EXITS, CRYPT, CRYPTS, CRYPT_ROOF, CRYPT_FRONT, CRYPT_DOOR, CRYPT_DOOR_OPEN, HEADSTONE, RAILING, DEADTREE, WEED, clearRound } from './duskmarch.js';
import { TILE } from './tiles.js';

// Tiles. Solid: yews, the chapel's broken walls, the court's wall, mourners, grave lamps, open graves, the court's gate
// shut, the founders' tomb (shut, open), a grave with a candle. Walkable: a grave mound, old flagstones, the gate open.
export const YEW = TILE.yew, RUIN = TILE.ruin, YARD_WALL = TILE.yardWall, MOURNER = TILE.mourner, GRAVE_LAMP = TILE.graveLamp, OPEN_GRAVE = TILE.openGrave, COURT_GATE = TILE.courtGate, TOMB = TILE.tomb, TOMB_OPEN = TILE.tombOpened, NAMED = TILE.namedGrave;
export const MOUND = TILE.mound, FLAGS = TILE.flags, COURT_GATE_OPEN = TILE.courtGateOpen;

export const SIDES = ['north', 'east', 'south', 'west'];
export const YARD = {
  map: 'mournfield',
  wards: {   // [x0, y0, x1, y1] inclusive, the ground inside each
    court: [6, 4, 25, 20], paupers: [29, 3, 45, 17], vaults: [48, 4, 71, 25], chapel: [29, 21, 43, 37], rows: [47, 36, 71, 54], sunken: [3, 36, 27, 57],
  },
  gate: [[15, 21], [16, 21]],
  tomb: { x: 15, y: 11 },
  stairs: { barrow: { x: 7, y: 5 }, crypt: { x: 24, y: 18 } },   // the court's two stairs, down to the north tomb and the catacombs
  // The mourners. side: where each must look; start: where it looks when you come; grave: its candle-lit grave, in its ward.
  mourners: [
    { who: 'the soldier', x: 11, y: 8, side: 'east', start: 'west', grave: [66, 45], text: '"JORREN HALE, soldier. He watched the road where the sun comes up, and said they would come by it. They did." The candle burns with no wick you can see.' },
    { who: 'the mother', x: 20, y: 8, side: 'west', start: 'north', grave: [8, 47], text: '"ELSPETH THORNE, mother of nine. Every evening she stood and watched the sun go down behind the wood, and called them in." The candle does not gutter in the wind.' },
    { who: 'the child', x: 11, y: 14, side: 'south', start: 'east', grave: [31, 5], text: '"WREN, aged seven. She would only ever sit where the noon sun fell on her face." Someone has left a ribbon. It is not faded.' },
    { who: 'the monk', x: 20, y: 14, side: 'north', start: 'south', grave: [57, 18], text: '"BROTHER ANSELM. He set his cell to face the cold, and never once saw the sun from it." The wax has never run.' },
  ],
  guard: [['rattler', 12, 11], ['rattler', 18, 11], ['shambler', 15, 15], ['haunt', 15, 8]],
  // Stardew by role: a treasure room some way down its mines (a stack of ore, a few geodes).
  loot: { gold: 5, iron: 5, geode: 3, gloommote: 2 },
  lamps: [[47, 29], [47, 32], [57, 29], [57, 32], [66, 29], [66, 32], [50, 34], [55, 34], [50, 27], [55, 27], [18, 35], [18, 47], [14, 56], [30, 28], [42, 28], [42, 33]],
  lampsFrom: 18 * 60,
};
// Saved in G.S.dusk.yard: the court's gate unbolted, the founders' tomb emptied, the north tomb's three lamps once lit
// together, the loose niche in the catacombs opened, the chest past it emptied.
const YARD_KEYS = ['gate', 'tomb', 'lamps', 'loose', 'hoard'];
export const cleanYard = (y) => Object.fromEntries(YARD_KEYS.map((k) => [k, !!y?.[k]]));
export const freshYard = () => cleanYard();
export const inWard = (ward, x, y) => { const [a, b, c, d] = YARD.wards[ward]; return x >= a && x <= c && y >= b && y <= d; };
// 272: each ward buries in its own way: the stones its graves have (names in data/sprites.js GRAVE_SHEET) and what lies over
// them (render/graveyard.js: 0 turned earth, 1 grown green, 2 kerb and gravel, 3 a ledger stone). A name twice is met twice as often.
export const BURIALS = {
  rows: { stones: ['slab', 'slabCross', 'slabSkull', 'slabTwin', 'slabLean', 'crossStone', 'slab', 'crossCeltic', 'slabBroken'], plots: [0, 1, 1, 2] },
  vaults: { stones: ['obelisk', 'urn', 'angel', 'crossCeltic', 'slabSkull'], plots: [2, 3] },
  paupers: { stones: ['crossWood', 'crossWoodLean', 'fieldstone', 'crossWood', 'fieldstone', 'crossStone'], plots: [0, 1] },
  sunken: { stones: ['slabLean', 'slabBroken', 'crossWoodLean', 'fieldstone', 'slabLean', 'crossStone'], plots: [1, 0, 1] },
  court: { stones: ['slabCross', 'obelisk', 'crossCeltic', 'urn'], plots: [3, 2] },
};
export function graveAt(x, y) {
  const w = BURIALS[Object.keys(BURIALS).find((k) => inWard(k, x, y))] || BURIALS.rows, h = Math.imul(x * 92821 + y * 68917 + 5, 1597334677) >>> 7;
  return { stone: w.stones[h % w.stones.length], plot: w.plots[(h >>> 9) % w.plots.length] };
}
// What a plain headstone says, picked by its place.
export const EPITAPHS = [
  'The name is worn away. Under it: "Loved."', '"TAM OSGOOD, ferryman. Paid his own fare."', '"Here lie two who would not be parted." There is only one name.',
  '"HESTER VANE. She kept bees. They came to the burying."', 'Lichen has taken all of it but a year, and the year is worn too.', '"PIERCE LOWELL, sexton. He dug all these but his own."',
  '"Mother." That is all.', '"ODA MARSH, midwife. Half the names here were first said by her."', 'The stone has been turned to face the other way.',
  '"RAFE BRINE, drowned. We buried his coat."', '"Sleep, and do not get up." It reads less like a blessing than a request.', '"ANSTICE COLE, bell-ringer. Listen."',
  'Fresh scratches run down the back of the stone, from the ground up.', '"CORBEN ASH. He owed me four shillings."', '"Three of the Harrow girls, one winter."', 'Someone has cut a small owl into the corner.',
];
export const epitaphAt = (x, y) => EPITAPHS[(x * 7 + y * 13) % EPITAPHS.length];

function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function mournfieldGrid() {
  const { w, h } = DUSK_SIZE.mournfield, m = Array.from({ length: h }, () => Array(w).fill(TILE.grass)), R = seeded(2040), W = YARD.wards;
  const fill = (x0, y0, x1, y1, t) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (m[y]?.[x] !== undefined) m[y][x] = t; };
  const ring = (x0, y0, x1, y1, t) => { fill(x0, y0, x1, y0, t); fill(x0, y1, x1, y1, t); fill(x0, y0, x0, y1, t); fill(x1, y0, x1, y1, t); };
  const grave = (x, y) => { m[y][x] = HEADSTONE; if (m[y + 1][x] === TILE.grass) m[y + 1][x] = MOUND; };
  // rough ground first: dead trees and weeds thick in the west, thin in the east
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const v = R(), k = x < 28 ? 1 : 0.35; if (v < 0.06 * k) m[y][x] = DEADTREE; else if (v < 0.2 * k) m[y][x] = WEED; }
  ring(0, 0, w - 1, h - 1, YEW);
  // the walks: the avenue from the town to the chapel; one north into Vault Street, south through the Rows; the Tangle's road
  fill(44, 30, w - 2, 31, TILE.path); fill(52, 27, 53, h - 2, TILE.path); fill(16, 33, 28, 34, TILE.path); fill(16, 33, 17, h - 2, TILE.path);
  for (let x = 46; x < w - 2; x += 4) if (x < 50 || x > 55) { m[28][x] = YEW; m[33][x] = YEW; }

  // the chapel: broken walls round a floor of old flags, the crypt house in its nave
  { const [x0, y0, x1, y1] = W.chapel;
    fill(x0, y0, x1, y1, FLAGS); ring(x0 - 1, y0 - 1, x1 + 1, y1 + 1, RUIN);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const v = R(); if (v < 0.2) m[y][x] = TILE.grass; else if (v < 0.24) m[y][x] = WEED; }
    fill(x1 + 1, 29, x1 + 1, 32, FLAGS); fill(x0 - 1, 33, x0 - 1, 34, FLAGS);   // its door, and the breach to the west
    for (const [x, y] of [[33, 20], [34, 20], [40, 38], [44, 25], [28, 26], [28, 27], [36, 38]]) m[y][x] = R() < 0.5 ? TILE.grass : FLAGS;   // gaps
    for (const y of [23, 27, 31, 35]) for (const x of [31, 41]) m[y][x] = TILE.rock;   // where its pillars stood
    fill(32, 26, 43, 26, FLAGS); fill(35, 26, 36, 31, FLAGS); fill(35, 30, 44, 31, FLAGS); fill(28, 33, 36, 34, FLAGS); }

  // Vault Street: three lanes of mausolea, each row railed across but for one gap, so the way zigzags to the north tomb
  { const [x0, y0, x1, y1] = W.vaults;
    fill(x0, y0, x1, y1, TILE.grass); ring(x0 - 1, y0 - 1, x1 + 1, y1 + 1, RAILING); fill(52, y1 + 1, 53, y1 + 1, TILE.path);
    for (const [row, gap] of [[20, [52, 54]], [15, [69, 71]], [10, [59, 60]]]) for (let x = x0; x <= x1; x++) if (x < gap[0] || x > gap[1]) m[row + 1][x] = RAILING;
    for (const [x, y] of [[49, 24], [58, 24], [63, 24], [68, 24], [49, 18], [62, 18], [66, 18], [49, 13], [56, 13], [66, 13], [70, 13], [50, 8], [55, 8], [70, 8]]) grave(x, y);
    for (const [x, y] of [[71, 25], [48, 17], [48, 7], [71, 7], [48, 25], [60, 23]]) m[y][x] = YEW;
    fill(52, 17, 53, 26, TILE.path); }
  // the Paupers' field: crosses and mounds, never quite in line
  { const [x0, y0, x1, y1] = W.paupers;
    fill(x0, y0, x1, y1, TILE.grass);
    for (let y = y0 + 2; y < y1; y += 3) for (let x = x0 + 2 + (y % 2); x <= x1 - 1; x += 3) if (R() < 0.85) grave(x, y);
    for (const [x, y] of [[29, 3], [45, 3], [37, 10], [29, 16]]) m[y][x] = DEADTREE; }
  // the Rows
  { const [x0, y0, x1, y1] = W.rows;
    fill(x0, y0, x1, y1, TILE.grass); ring(x0 - 1, y0 - 1, x1 + 1, y1 + 1, RAILING);
    fill(52, y0 - 1, 53, y1 + 1, TILE.path); fill(x0 - 1, 45, x0 - 1, 46, TILE.grass);
    for (let y = y0 + 1; y < y1; y += 3) for (let x = x0 + 1 + (R() < 0.5 ? 1 : 0); x <= x1; x += 2) {
      if ((x >= 51 && x <= 54) || R() < 0.14) continue;
      if (R() < 0.04) m[y][x] = OPEN_GRAVE; else grave(x, y);
    }
    for (const [x, y] of [[47, 54], [71, 54], [71, 36], [60, 48]]) m[y][x] = YEW; }
  // the Sunken Plot: black pools the graves went into, open pits
  { const [x0, y0] = W.sunken;
    for (const [x, y, a, b] of [[4, 38, 5, 3], [20, 38, 6, 4], [4, 51, 7, 4], [21, 50, 6, 5], [9, 43, 4, 2]]) {
      fill(x, y, x + a - 1, y + b - 1, TILE.water); for (const [i, j] of [[x, y], [x + a - 1, y], [x, y + b - 1], [x + a - 1, y + b - 1]]) m[j][i] = TILE.grass; }
    for (let y = y0 + 1; y < 56; y += 3) for (let x = x0 + 1; x < 28; x += 3) if (m[y][x] === TILE.grass && m[y + 1][x] === TILE.grass && R() < 0.75) { if (R() < 0.18) m[y][x] = OPEN_GRAVE; else grave(x, y); } }
  // the Founders' Court
  { const [x0, y0, x1, y1] = W.court;
    fill(x0, y0, x1, y1, TILE.grass); ring(x0 - 1, y0 - 1, x1 + 1, y1 + 1, YARD_WALL);
    fill(10, 7, 21, 15, FLAGS); fill(15, 16, 16, y1, FLAGS); fill(7, 6, 7, 11, FLAGS); fill(8, 11, 9, 11, FLAGS); fill(22, 12, 23, 12, FLAGS); fill(23, 12, 23, 18, FLAGS);
    for (const [x, y] of [[6, 4], [25, 4], [6, 20], [25, 20], [12, 5], [19, 5], [12, 18], [19, 18], [9, 16], [9, 5], [22, 5]]) m[y][x] = YEW;
    for (const [x, y] of [[8, 13], [8, 16], [22, 8], [22, 15], [14, 4], [17, 4]]) grave(x, y);
    m[YARD.tomb.y][YARD.tomb.x] = TOMB;
    for (const q of YARD.mourners) m[q.y][q.x] = MOURNER;
    for (const s of Object.values(YARD.stairs)) m[s.y][s.x] = TILE.exit;
    for (const [x, y] of YARD.gate) { m[y][x] = COURT_GATE; m[y + 1][x] = TILE.path; }
    fill(15, 23, 16, 34, TILE.path); }

  for (const [x, y, wd] of CRYPTS) { fill(x, y, x + wd - 1, y, CRYPT_ROOF); fill(x, y + 1, x + wd - 1, y + 1, CRYPT_FRONT); for (let i = x; i < x + wd; i++) if (m[y + 2][i] !== TILE.path && m[y + 2][i] !== FLAGS) m[y + 2][i] = TILE.grass; }
  m[CRYPT.door.y][CRYPT.door.x] = CRYPT_DOOR;
  for (const q of YARD.mourners) { const [x, y] = q.grave; m[y][x] = NAMED; for (const [a, b] of [[x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]]) if (m[b][a] !== TILE.path) m[b][a] = a === x && b === y + 1 ? MOUND : TILE.grass; }
  for (const [x, y] of YARD.lamps) m[y][x] = GRAVE_LAMP;
  for (const e of DUSK_EXITS.mournfield) m[e.at[1]][e.at[0]] = TILE.exit;
  clearRound(m, DUSK_EXITS.mournfield);

  // Nothing walled off by chance: a pocket of ground behind stones or pools opens into the rest (the court is shut on purpose).
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], SOFT = new Set([HEADSTONE, DEADTREE, OPEN_GRAVE]), walk = (t) => 'gPE'.includes(t) || t === WEED || t === MOUND || t === FLAGS || t === CRYPT_DOOR_OPEN;
  for (let guard = 0; guard < 60; guard++) {
    const seen = new Set(['74,30']), todo = [[74, 30]];
    const run = () => { while (todo.length) { const [x, y] = todo.pop(); for (const [a, b] of D4) { const k = `${x + a},${y + b}`; if (!seen.has(k) && m[y + b]?.[x + a] !== undefined && walk(m[y + b][x + a])) { seen.add(k); todo.push([x + a, y + b]); } } } };
    run();
    let fix = null;
    for (let y = 1; y < h - 1 && !fix; y++) for (let x = 1; x < w - 1 && !fix; x++) if (SOFT.has(m[y][x]) && !inWard('court', x, y)) {
      const n = D4.map(([a, b]) => [x + a, y + b]).filter(([a, b]) => walk(m[b][a]));
      if (n.some((p) => seen.has(p.join())) && n.some((p) => !seen.has(p.join()))) fix = [x, y];
    }
    if (!fix) break;
    m[fix[1]][fix[0]] = TILE.grass;
  }
  return m;
}
