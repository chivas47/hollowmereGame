// 274: the island as a place to explore (data/maps.js islandGrid, digsiteGrid). The old landing (the farm plot, the pond,
// the jetty, the puzzles) keeps every tile it had, in the north-west; the land now runs on east into a jungle and bends
// south round a harbour, to a long strand and a ruined court. All here is places and words; systems/isle.js runs them.
import { TILE } from './tiles.js';

export const ISLE = { id: 'island', w: 60, h: 44 };
// Row by row from the harbour's top: the first and the last column of dry land (sea outside them).
const COAST = [[24, 59], [25, 59], [26, 59], [27, 59], [27, 59], [28, 59], [28, 59], [28, 59], [28, 59], [28, 59], [28, 59], [27, 59], [27, 58], [26, 58], [26, 57], [25, 57], [24, 56],
  [22, 56], [20, 55], [18, 55], [17, 54], [16, 53], [16, 52], [17, 51], [19, 49], [23, 47], [28, 45], [34, 42]];
const COAST_TOP = 14;
export const SAND_DEEP = 2;   // tiles of beach between the sea and the green
// The islet in the harbour: [column, row, half width, half height]; the stones that lead to it, bare at low tide.
export const ISLET = { at: [17, 22, 3.4, 2.4], stones: [[21, 22], [22, 22], [23, 22], [24, 22], [25, 22], [26, 22], [27, 22]] };
export const LOW_TIDE = { from: 13 * 60, to: 18 * 60 };

// The jungle: everything east of the landing is trees but for these. Clearings: [column, row, half width, half height].
const CLEARINGS = {
  camp: [34, 17, 4.6, 2.6], roost: [40, 4, 5.4, 2.7], pool: [51, 5, 6, 3.6], glade: [30, 4, 2.7, 2.2], fern: [38, 26, 4.4, 2.6],
  court: [49, 18, 6.4, 5.4], lookout: [55, 14, 2.6, 2.2], hollow: [29.5, 8, 2, 0.9],
};
// The road to the bridge, trodden earth; and the trails, green and two tiles wide, each through its corners in turn.
const ROAD = [[19, 10], [27, 10], [27, 11], [28, 11], [28, 12], [34, 12], [34, 11], [35, 11], [35, 10], [36, 10], [36, 9], [42, 9], [42, 10], [43, 10], [43, 11], [51, 11], [51, 10], [58, 10]];   // it bends a step at a time, so its edges run aslant
const TRAILS = [
  [[31, 12], [31, 17]], [[34, 19], [34, 23], [37, 23], [37, 28], [33, 28], [33, 32]],   // the camp, down to the strand
  [[39, 9], [39, 6]], [[36, 3], [33, 3]],                          // the Roost, and the way on nobody mentions
  [[48, 11], [48, 7]], [[44, 11], [44, 23], [50, 23]],             // the pool; the court
  [[50, 23], [50, 28], [47, 28], [47, 36]], [[41, 26], [44, 26], [44, 23]],   // on to the east shore, and across
  [[54, 10], [54, 14]], [[24, 17], [31, 17]], [[28, 9], [28, 9]], [[23, 11], [23, 11]], [[43, 12], [42, 12]],   // the lookout; the camp from the harbour's sand; three nooks
  [[33, 39], [42, 39]],   // behind the wreck: the strand and the far shore join
];
export const COURT = { box: [45, 15, 53, 20], gate: [49, 20], cache: [49, 16] };
export const BRIDGE_AT = { x: 59, y: 10 };   // the old bridge, on the island's east edge
export const CAMP = { nuts: 20, at: [33, 15], w: 4, h: 2, wake: { x: 35, y: 17, dir: 'down' }, time: 6 * 60 };   // Stardew's island farmhouse: 20 walnuts

const each = (m, fn) => m.forEach((row, y) => row.forEach((_, x) => fn(x, y)));
const oval = ([cx, cy, a, b], x, y) => ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 <= 1;
function trail(m, pts, wide, t, over) {
  for (let i = 1; i < pts.length; i++) {
    let [x, y] = pts[i - 1]; const [a, b] = pts[i];
    for (;;) {
      for (let j = 0; j < wide; j++) for (let k = 0; k < wide; k++) if (over(m[y + j]?.[x + k])) m[y + j][x + k] = t;
      if (x === a && y === b) break;
      x += Math.sign(a - x); if (x === a) y += Math.sign(b - y);
    }
  }
}
// Everything past the old landing, written over a grid that has the landing in its corner.
export function growIsle(m) {
  const { w, h } = ISLE, east = (x, y) => x > 22 || y >= COAST_TOP, tree = (t) => t === TILE.tree;
  each(m, (x, y) => {
    if (!east(x, y)) return;
    const row = y < COAST_TOP ? [0, w - 1] : COAST[y - COAST_TOP];   // none: open sea
    m[y][x] = (row && x >= row[0] && x <= row[1]) || oval(ISLET.at, x, y) ? TILE.tree : TILE.water;
  });
  for (const c of Object.values(CLEARINGS)) each(m, (x, y) => { if (east(x, y) && y > 0 && oval(c, x, y) && tree(m[y][x])) m[y][x] = TILE.grass; });
  for (const t of TRAILS) trail(m, t, 2, TILE.grass, tree);
  // the beach: whatever lies this near the sea
  const wet = m.map((r) => r.map((t) => t === TILE.water));
  const by = (x, y) => { for (let j = -SAND_DEEP; j <= SAND_DEEP; j++) for (let i = -SAND_DEEP; i <= SAND_DEEP; i++) if (wet[y + j]?.[x + i] && Math.abs(i) + Math.abs(j) <= SAND_DEEP + 1) return true; return false; };
  each(m, (x, y) => { if (east(x, y) && !wet[y][x] && y > 11 && x < w - 1 && (by(x, y) || (y > 36 && !tree(m[y][x])) || (y > 30 + Math.sin(x * 1.7) * 1.2 && x < 33.4 + Math.sin(y * 1.1) * 1.8))) m[y][x] = TILE.sand; });
  trail(m, ROAD, 1, TILE.path, (t) => t === TILE.tree || t === TILE.grass || t === TILE.sand);
  // the pool under the falls
  for (let y = 1; y <= 5; y++) for (let x = 50; x <= 54; x++) if (oval([52, 3, 2.7, 2.6], x, y)) m[y][x] = TILE.water;
  for (let y = 0; y < 3; y++) for (const x of [48, 49, 50, 53, 54, 55]) m[y][x] = TILE.fallsCliff;
  m[0][51] = m[0][52] = TILE.fallsCliff;   // and the rock they come over
  // the Pilots' Court
  const [x0, y0, x1, y1] = COURT.box;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m[y][x] = x === x0 || x === x1 || y === y0 || y === y1 ? TILE.pilotWall : TILE.path;
  for (const [x, y] of [[x0, y0], [x1, y1 - 1], [x1, y1 - 2]]) m[y][x] = TILE.tree;   // where the jungle has come through
  m[COURT.gate[1]][COURT.gate[0]] = TILE.pilotGate; m[COURT.cache[1]][COURT.cache[0]] = TILE.pilotCache;
  for (let y = COURT.gate[1] + 1; y <= 23; y++) m[y][COURT.gate[0]] = TILE.path;
  for (const [x, y] of ISLET.stones) m[y][x] = TILE.tideStoneWet;
  for (const s of STATUES) m[s.y][s.x] = TILE.pilotStone;
  for (let y = 0; y < CAMP.h; y++) for (let x = 0; x < CAMP.w; x++) m[CAMP.at[1] + y][CAMP.at[0] + x] = TILE.isleCamp;
  m[PERCH.y][PERCH.x] = TILE.parrotPerch;
  m[ROOST.y][ROOST.x] = TILE.roostFig; m[BRIDGE_AT.y][BRIDGE_AT.x] = TILE.islandBridge;
  setDecor(m, ISLE.id);
  for (const [x, y] of PALMS) if (m[y][x] === TILE.sand || m[y][x] === TILE.grass) m[y][x] = TILE.tree;
  return m;
}
// Trees out on the sand and in the clearings.
const PALMS = [[27, 14], [29, 21], [30, 18], [29, 26], [27, 29], [16, 21], [18, 24], [21, 34], [25, 32], [24, 37], [29, 35], [31, 39], [38, 39], [43, 36], [49, 32], [53, 30], [32, 16], [44, 3], [55, 7], [41, 26], [36, 4],
  [32, 5], [45, 3], [40, 27], [54, 21], [36, 5], [44, 5], [26, 31], [20, 33], [31, 33], [48, 33]];

// Old stones and diggers' things, each solid: [picture (render/isle.js DECOR_ART), column, row]; how many tiles wide each is.
// 275: the pilots' old garden, which the landing's farm plot is (render/isle.js drawGround): its beds as boxes of tiles, the
// stepping stones between them up to the Smoke Peak, and what has sown itself (a name twice comes up twice as often).
// It is only drawn: none of it is a tile, so it is in no one's way and nothing of it is saved.
export const GARDEN = { map: 'island', beds: [[4, 3, 10, 8], [12, 3, 17, 8]], steps: [[11, 2], [11, 3], [11, 4], [11, 5], [11, 6], [11, 7], [11, 8]],
  sown: ['plain', 'plain', 'plain', 'plain', 'plain', 'sprouts', 'weeds', 'weeds', 'clover', 'clover', 'vine', 'blooms'] };
export const DECOR_WIDE = { pillar: 1, stub: 1, fallen: 2, blocks: 2, urns: 1, sandstone: 1, outcrop: 2, spoil: 2, trench: 3, trenchpots: 3, trenchbone: 3, drypillar: 1, drystub: 1, dryfallen: 2, dryblocks: 2 };
export const DECOR = {
  island: [['pillar', 47, 22], ['pillar', 51, 22], ['stub', 45, 14], ['fallen', 55, 16], ['blocks', 46, 14], ['pillar', 53, 14], ['stub', 44, 21],   // round the court
    ['blocks', 46, 6], ['fallen', 40, 28], ['stub', 18, 23], ['blocks', 21, 37], ['stub', 27, 37], ['fallen', 43, 38]],
  digsite: [['trench', 11, 13], ['trenchpots', 24, 18], ['trenchbone', 14, 5], ['spoil', 15, 13], ['spoil', 21, 18], ['spoil', 18, 4], ['urns', 9, 6], ['urns', 27, 12], ['urns', 14, 12], ['drypillar', 26, 4], ['drystub', 28, 4], ['dryfallen', 30, 5], ['drypillar', 32, 9], ['drystub', 32, 13], ['dryblocks', 9, 18],
    ['sandstone', 6, 3], ['outcrop', 11, 2], ['sandstone', 7, 13], ['outcrop', 24, 2], ['sandstone', 33, 4], ['outcrop', 32, 16], ['sandstone', 13, 19], ['outcrop', 4, 20], ['sandstone', 22, 21], ['sandstone', 31, 20], ['sandstone', 15, 16]],
};
const setDecor = (m, id) => DECOR[id].forEach(([k, x, y]) => { for (let i = 0; i < DECOR_WIDE[k]; i++) for (let j = 0; j < (k.startsWith('trench') ? 2 : 1); j++) m[y - j][x + i] = TILE.isleDecor; });

// Tuppence, who keeps the count of every nut on the island: her post stands in the water by the jetty.
export const PERCH = { x: 12, y: 14 };
export const ROOST = { x: 40, y: 3 };   // the great fig where the flock sleeps

// Four stone birds that once showed the pilots in. Turned the right way, all four, they open the court.
export const SIDES = ['north', 'east', 'south', 'west'];
export const STATUES = [
  { id: 'landing', x: 3, y: 11, who: 'the stone gull', place: 'the landing', side: 'south', start: 'north' },
  { id: 'pool', x: 47, y: 4, who: 'the stone heron', place: 'the pool under the falls', side: 'east', start: 'south' },
  { id: 'strand', x: 23, y: 34, who: 'the stone turtledove', place: 'the long strand', side: 'west', start: 'east' },
  { id: 'islet', x: 17, y: 21, who: 'the stone parrot', place: 'the islet', side: 'north', start: 'west' },
];
export const COURT_LOOT = { ambergem: 2, frosttear: 1 };
export const COURT_NUTS = 5;   // Stardew's island: its larger puzzles give 5

// The pages of the old pilot's log (Rook's father), each lying in a tin somewhere (data/vignettes.js: log names its page).
// The first four each say how one bird stood, and none lies beside the bird it speaks of.
export const LOG_NUTS = 3;
export const LOG = ['log1', 'log2', 'log3', 'log4', 'log5'];
// Every page found: Rook reads them, and takes you over for nothing from then on.

// The daily trail: a scarlet parrot that flies ahead of you from perch to perch, a new way each day, and drops what it
// was carrying at the end of it: a tide nut and one find. The island's repeatable source (Stardew's island pays walnuts
// for golden coconuts and its qi quests; ours is one a day), so nuts spent at the trader never shut a way for good.
export const TRAIL = { near: 2.6, fly: 0.9, nuts: 1, finds: [['firewort', 4], ['milkhusk', 4], ['moonorchid', 3], ['geode', 2], ['ambergem', 1]] };
export const ROUTES = [
  { word: 'on the road east', perches: [[25, 10], [31, 13], [36, 9], [40, 9], [39, 6], [43, 4]] },
  { word: 'along the harbour sand', perches: [[25, 13], [27, 17], [29, 20], [29, 24], [27, 28], [22, 32], [20, 35]] },
  { word: 'on the road east', perches: [[25, 10], [31, 12], [32, 18], [35, 21], [38, 25], [35, 28], [33, 33]] },
  { word: 'where the road bends north', perches: [[35, 10], [42, 9], [48, 10], [49, 7], [53, 7]] },
  { word: 'where the road bends north', perches: [[36, 9], [44, 12], [45, 22], [50, 24], [50, 28], [47, 32], [42, 39]] },
  { word: 'on the road east', perches: [[26, 10], [31, 13], [36, 9], [40, 7], [37, 3], [33, 4], [30, 5]] },
];
export const SIGHT_NUTS = 2;   // for reading every sight on the island

// The dig site, grown east and south of its old square.
export const DIGS = { w: 36, h: 24 };
export function growDigs(m) {
  const { w, h } = DIGS, put = (list, t) => list.forEach(([x, y]) => { m[y][x] = t; });
  for (const [x0, y0, x1, y1] of [[4, 10, 18, 10], [18, 9, 19, 9], [19, 8, 20, 8], [20, 7, 28, 7], [28, 8, 29, 8], [29, 9, 30, 9], [30, 10, 30, 13], [29, 14, 30, 14], [20, 15, 29, 15], [19, 16, 20, 16], [18, 17, 19, 17], [18, 18, 18, 19]]) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m[y][x] = TILE.path;
  setDecor(m, 'digsite');
  put([[1, 1], [2, 1], [1, 2], [w - 2, 1], [w - 2, 2], [w - 3, 1], [w - 2, h - 2], [w - 3, h - 2], [1, h - 2], [2, h - 2], [1, h - 3], [10, 5], [27, 21], [12, 21], [33, 9]], TILE.tree);
  return m;
}

// This island's own part of a save (G.S.isle): pages read, sights read, which way each stone bird looks (only once turned),
// the court's gate and chest, the camp, today's trail and how far along it, and whether Tuppence rides on your shoulder.
export const freshIsle = () => ({ log: [], sights: [], sightsDone: false, sides: {}, gate: false, cache: false, camp: false, trail: { day: 0, at: 0 }, shoulder: false });
export function cleanIsle(o) {
  const c = o && typeof o === 'object' ? o : {}, words = (l) => [...new Set((Array.isArray(l) ? l : []).filter((k) => typeof k === 'string'))], t = c.trail || {};
  return { log: words(c.log).filter((k) => LOG.includes(k)), sights: words(c.sights), sightsDone: !!c.sightsDone,
    sides: Object.fromEntries(STATUES.filter((s) => SIDES.includes(c.sides?.[s.id])).map((s) => [s.id, c.sides[s.id]])),
    gate: !!c.gate, cache: !!c.gate && !!c.cache, camp: !!c.camp, trail: { day: +t.day || 0, at: Math.max(0, Math.floor(+t.at || 0)) }, shoulder: !!c.shoulder };
}

// v65: the island (Stardew's Ginger Island), reached on Rook's old boat from the end of the beach pier.
// Stardew: Willy's boat is repaired with 200 hardwood, 5 iridium bars and 5 battery packs (ours: umbrite bars and
// storm cells), then the trip costs 1,000g there and back. The island farm grows any crop in any season.
export const BOAT = { repair: { hardwood: 200, umbritebar: 5, stormcell: 5 }, fare: 1000,   // 274: nothing once the old pilot's log is whole (systems/island.js fare)
  from: 9 * 60, to: 17 * 60 };
