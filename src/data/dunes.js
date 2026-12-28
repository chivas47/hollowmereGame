// Roadmap 276: the Dunes as a place to explore (systems/dunes.js). Nuno (25 December 2026): "Review the desert, make it
// so it is a game expansion, expand area if needed, does it have fun exploration, does it bring appeal to go there".
// It was one screen with five things to press. The coach's end stays as it was, tile for tile, in the north-west
// corner; the sands run on east and south of it, and hold:
//   the Mirror Court (north-east): turn bronze mirrors to walk a beam of sun onto a stone eye, by day only
//   the Ribs (south-west): a beast's bones, a disc in its skull, and three waves that rise when you reach for it
//   the Three Sisters (south-east): standing stones whose words cross at the tile to dig
//   Each gives a bronze disc, in any order; the three open the Buried Gate, in the middle, and the Sun Vault under it:
//   one beam, five mirrors, three doors, and a last hall whose court gets up.
//   The Far Well: rest once a visit. Nooks: one of six holds a cache each week. Dig marks and desert forage each morning.
//   Creatures of the sand by day, and the sand's dead after dark; the puzzles, the well and the coach's end stay quiet.
// Stardew by role: its Skull Key chain, desert forage (cactus fruit 75g, coconut 100g), artifact spots, and the fast way
// to the desert as what you earn (its totem and obelisk): here the driver's token, free rides at any hour.
// Sketch (72 x 48):
//   [coach's end]===road===.        [ Mirror Court ]
//                          [Buried Gate]       |
//   [ the Ribs ]---[Far Well]         \---[ Three Sisters ]
import { TILE } from './tiles.js';
import { PAGES } from './dunewinds.js';   // 279

export const DUNES_SIZE = { w: 72, h: 48 };
const DAY = [6 * 60, 18 * 60];   // when the sun stands high enough for the court
export const DUNES = {
  map: 'desert', vault: 'sunvault',
  settled: [0, 0, 24, 15],   // the coach's end: nothing from the sands comes in
  places: {   // named the first time you walk into each
    court: { name: 'The Mirror Court', rect: [52, 4, 66, 14], where: 'to the north-east, past the end of the road', say: 'Bronze mirrors on stone feet, and a shaft of sun with nowhere to go.' },
    gate: { name: 'The Buried Gate', rect: [31, 18, 43, 27], where: 'south of where the road ends', say: 'A door as tall as a house, up to its knees in sand.' },
    well: { name: 'The Far Well', rect: [23, 30, 33, 38], where: 'south-west of the Buried Gate', say: 'Water, shade, and somebody\'s cup left on the stone.' },
    ribs: { name: 'The Ribs', rect: [5, 25, 20, 40], where: 'in the south-west, past the Far Well', say: 'Whatever this was, it was longer than the coach road is wide.' },
    sisters: { name: 'The Three Sisters', rect: [48, 29, 66, 43], where: 'in the south-east', say: 'Three stones standing apart, as if they had argued.' },
  },
  discs: { court: 'the day disc', ribs: 'the bone disc', sisters: 'the deep disc' },
  gate: { at: [[36, 19], [37, 19], [38, 19]], walls: [32, 18, 42, 19], stand: { x: 37, y: 20 } },
  rest: [30, 31], pool: [26, 33, 29, 35],
  // Mirrors stand as '/' (0) or '\\' (1). start: how they stand on a new farm. sun: where the beam comes in, going right.
  court: { sun: [53, 12], hours: DAY, mirrors: [[58, 12], [58, 6], [63, 6], [63, 10], [60, 10]], start: [1, 1, 0, 1, 1], eyes: { court: [60, 13] } },
  ribs: { skull: [[5, 31], [6, 31], [5, 32], [6, 32], [5, 33], [6, 33], [4, 32], [3, 32]], spine: [[9, 32], [11, 32], [13, 32], [15, 32], [17, 32]], bones: [9, 11, 13, 15, 17], field: [8, 27, 19, 38],
    waves: [[['scuttler', 3]], [['scuttler', 2], ['wraith', 2]], [['bull', 1], ['wraith', 2]]] },
  sisters: { dig: [61, 33], stones: [
    { at: [51, 33], name: 'the eldest', text: 'Cut deep, and still sharp: "I am the eldest. I have looked east, straight along the sand, since before there was a road. What we buried lies somewhere on my line."' },
    { at: [55, 38], name: 'the middle sister', text: 'The words lean: "I am the middle one. Dig at my feet, it is right here." Below it, in the eldest\'s hand: "She lies. She always has."' },
    { at: [61, 41], name: 'the youngest', text: 'Small, neat letters: "I am the youngest. I look north, straight up, and never blink. It lies where my look crosses my sister\'s."' }] },
  nooks: [ // the week's cache lies in one: [x, y], the way you hear of it, and where its alley leaves the open sand
    { at: [29, 2], say: 'just north of the road', from: [29, 7] }, { at: [69, 3], say: 'behind the Mirror Court', from: [68, 17] },
    { at: [69, 45], say: 'in the far south-east corner', from: [65, 43] }, { at: [38, 45], say: 'along the southern edge', from: [40, 42] },
    { at: [2, 45], say: 'in the far south-west corner', from: [6, 41] }, { at: [2, 19], say: 'south of the oasis pond, by the western edge', from: [11, 20] }],
  digs: 5, digEnergy: 2,
  dig: [['geode', 5], ['frostgeode', 3], ['quartz', 4], ['ambergem', 3], ['bronzebell', 2], ['runetablet', 1], ['sunmask', 0.3]],
  cache: [{ goldbar: 3, ambergem: 2 }, { frostgeode: 4, runetablet: 1 }, { umbrite: 4, geode: 4 }, { ironbar: 5, bronzebell: 1, goldbar: 1 }],
  // These are the Cavern's kinds, whose stats grow with depth: floor is the strength they have here (0 damage without it).
  day: { kinds: [['scuttler', 4], ['bull', 1]], n: [8, 10] }, night: { from: 20 * 60, kinds: [['wraith', 1]], n: [6, 8] }, away: 10,
  tough: { floor: 70, hp: 0.6, dmg: 0.8 }, vaultTough: { floor: 100, hp: 0.6, dmg: 0.8 },
};

// The Sun Vault (36 x 30): the way in at the bottom, the hall of the beam, a room at each side, the last hall above.
export const VAULT = {
  size: { w: 36, h: 30 }, out: [17, 28], land: { x: 17, y: 27 },
  rooms: [[14, 23, 21, 27], [17, 20, 18, 23], [8, 12, 27, 19], [6, 15, 7, 15], [2, 13, 5, 18], [28, 16, 29, 16], [30, 13, 33, 18], [16, 9, 17, 11], [9, 2, 26, 8]],
  pillars: [[10, 13], [25, 13], [25, 18], [12, 4], [23, 4], [12, 7], [23, 7]],
  sun: [8, 16], mirrors: [[13, 16], [13, 13], [19, 13], [19, 19], [13, 18]], start: [1, 0, 1, 0, 1],
  // each eye opens its door: rows of tiles that are shut until it is lit
  eyes: { north: [19, 11], west: [7, 18], east: [28, 19] },
  doors: { north: [[16, 11], [17, 11]], west: [[7, 15]], east: [[28, 16]] },
  chests: { west: [3, 15], east: [32, 15], hoard: [17, 3] },
  loot: { west: { runetablet: 1, ambergem: 3 }, east: { umbritebar: 1, emberquartz: 2 }, hoard: { sunmask: 1, umbritebar: 3 } },
  guard: [['wraith', 3]], hall: [10, 3, 25, 8],
  waves: [[['wraith', 4]], [['scuttler', 3], ['wraith', 2]], [['bull', 2], ['wraith', 3]]],
  heap: { from: 13, to: 20, y: 2 },   // 278: the hoard itself, along the back wall behind its chest
  plaque: [15, 24], says: 'Over the arch: "One sun, three doors. It goes where it is sent. The court beyond the north door rises for nobody but thieves and kings."',
};
export const DISC_KEYS = Object.keys(DUNES.discs), EYE_KEYS = Object.keys(VAULT.eyes), CHEST_KEYS = Object.keys(VAULT.chests);

export const freshDunes = () => ({ found: [], discs: [], gate: false, token: false, court: [...DUNES.court.start], mirrors: [...VAULT.start],
  eyes: [], chests: [], beaten: false, digDay: 0, digs: [], week: -1, nook: 0, taken: false, pages: 0, truth: false, wagon: 0 });
// A saved copy made safe: junk dropped, missing steps as a fresh farm's.
export function cleanDunes(v) {
  const o = v && typeof v === 'object' ? v : {}, f = freshDunes();
  const list = (l, ok) => [...new Set((Array.isArray(l) ? l : []).filter(ok))], num = (n, d) => (Number.isInteger(n) ? n : d);
  const turns = (l, d) => (Array.isArray(l) && l.length === d.length && l.every((t) => t === 0 || t === 1) ? [...l] : d);
  return { found: list(o.found, (k) => Object.hasOwn(DUNES.places, k)), discs: list(o.discs, (k) => DISC_KEYS.includes(k)), gate: !!o.gate, token: !!o.token,
    court: turns(o.court, f.court), mirrors: turns(o.mirrors, f.mirrors), eyes: list(o.eyes, (k) => EYE_KEYS.includes(k)), chests: list(o.chests, (k) => CHEST_KEYS.includes(k)),
    beaten: !!o.beaten, digDay: num(o.digDay, 0), digs: list(o.digs, (k) => /^\d+,\d+$/.test(k)), week: num(o.week, -1),
    nook: Math.max(0, Math.min(DUNES.nooks.length - 1, num(o.nook, 0))), taken: !!o.taken,
    pages: Math.max(0, Math.min(PAGES.length, num(o.pages, 0))), truth: !!o.truth, wagon: num(o.wagon, 0) };
}

export const within = ([x0, y0, x1, y1], x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

// Follows a beam from its sun, going right, mirror to mirror. open(x, y): light passes there. Returns the corners it
// turns at (first the sun, last where it stops), the eye it lands on, or null, and every eye it lights: light goes through
// those named in glass (279: data/sunstair.js).
export function beam({ sun, mirrors, eyes, glass = [] }, turns, open, dark = null) {   // dark: the mirror (its place in the list) that has something over it: the light ends there (321)
  let [x, y] = sun, dx = 1, dy = 0;
  const pts = [[x, y]], lit = [];
  for (let guard = 0; guard < 400; guard++) {
    x += dx; y += dy;
    const i = mirrors.findIndex(([a, b]) => a === x && b === y);
    if (i >= 0) { pts.push([x, y]); if (i === dark) break; [dx, dy] = turns[i] ? [dy, dx] : [-dy, -dx]; continue; }
    const eye = Object.keys(eyes).find((k) => eyes[k][0] === x && eyes[k][1] === y);
    if (eye) { if (!lit.includes(eye)) lit.push(eye); if (glass.includes(eye)) continue; pts.push([x, y]); return { pts, eye, lit }; }
    if (!open(x, y)) { pts.push([x - dx, y - dy]); break; }
  }
  return { pts, eye: null, lit };
}

// ---- the ground ----
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const grow = ([x0, y0, x1, y1], n) => [x0 - n, y0 - n, x1 + n, y1 + n];

// settle(m): draws the coach's end into the corner of the new map, as it has always been (data/maps.js).
export function dunesGrid(settle) {
  const { w, h } = DUNES_SIZE, D = DUNES, R = seeded(268), G = TILE.grass;   // open sand is the map's plain ground (MAPS.desert.ground)
  const m = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => (x === 0 || y === 0 || x === w - 1 || y === h - 1 ? TILE.sandstone : G)));
  const fill = ([x0, y0, x1, y1], t) => { for (let y = Math.max(1, y0); y <= Math.min(h - 2, y1); y++) for (let x = Math.max(1, x0); x <= Math.min(w - 2, x1); x++) m[y][x] = t; };
  // ridges of sandstone: smooth noise, longer east to west, as the wind cuts them
  const cell = Array.from({ length: 20 }, () => Array.from({ length: 20 }, R)), ease = (t) => t * t * (3 - 2 * t);
  const noise = (x, y) => { const X = x / 6, Y = y / 3.4, i = Math.floor(X), j = Math.floor(Y), a = ease(X - i), b = ease(Y - j); return (cell[j][i] * (1 - a) + cell[j][i + 1] * a) * (1 - b) + (cell[j + 1][i] * (1 - a) + cell[j + 1][i + 1] * a) * b; };
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (noise(x, y) > 0.48) m[y][x] = TILE.sandstone;
  const alley = (from, to, wide) => {   // a way that wanders a little
    let [x, y] = from;
    for (let guard = 0; guard < 300 && (x !== to[0] || y !== to[1]); guard++) {
      fill([x, y, x + wide - 1, y + wide - 1], G);
      const ax = Math.abs(to[0] - x), ay = Math.abs(to[1] - y);
      if (R() * (ax + ay) < ax) x += Math.sign(to[0] - x); else y += Math.sign(to[1] - y);
    }
    fill([...to, to[0] + wide - 1, to[1] + wide - 1], G);
  };
  fill([22, 6, 35, 10], G);
  for (const [a, b] of [[[34, 8], [47, 10]], [[47, 10], [56, 18]], [[56, 18], [55, 16]], [[34, 9], [34, 17]], [[32, 26], [29, 30]], [[24, 34], [20, 32]],
    [[43, 26], [48, 33]], [[58, 17], [66, 21]], [[66, 21], [64, 29]], [[12, 16], [12, 26]], [[31, 38], [40, 42]], [[40, 42], [49, 42]]]) alley(a, b, 3);
  fill(grow(D.places.court.rect, 1), TILE.sandstone);
  for (const { rect } of Object.values(D.places)) fill(rect, G);
  fill([54, 15, 56, 17], G);   // the court's one way in, clear of every line the beam can take
  for (const n of D.nooks) alley(n.from, n.at, 1);

  settle(m);
  for (let y = 1; y < 15; y++) m[y][23] = y < 6 || y > 10 ? TILE.sandstone : G;   // its old edge, open where the road leaves
  for (let x = 1; x < 24; x++) m[15][x] = x >= 11 && x <= 15 ? G : TILE.sandstone;
  for (const [x, y] of [[2, 15], [5, 15], [9, 15], [17, 15], [20, 15], [23, 5], [23, 11]]) m[y][x] = TILE.palm;
  fill([21, 8, 34, 8], TILE.path);

  // the Buried Gate, its wings half under
  for (let x = 32; x <= 42; x++) for (const y of [18, 19]) m[y][x] = TILE.duneRuin;
  m[18][32] = m[18][42] = G;
  for (const [x, y] of D.gate.at) m[y][x] = TILE.sunGate;
  for (const [x, y] of [[33, 23], [41, 23], [33, 26], [41, 26]]) m[y][x] = TILE.duneRuin;
  // the Far Well
  fill(D.pool, TILE.water); for (const x of [D.pool[0], D.pool[2]]) for (const y of [D.pool[1], D.pool[3]]) m[y][x] = G;   // 351: round
  m[D.rest[1]][D.rest[0]] = TILE.restStone;
  for (const [x, y] of [[25, 32], [30, 34], [24, 36], [28, 37], [31, 36], [26, 31]]) m[y][x] = TILE.palm;
  // the Ribs
  for (const [x, y] of D.ribs.skull) m[y][x] = TILE.beastSkull;
  for (const x of D.ribs.bones) for (const y of [29, 35]) m[y][x] = TILE.rib;
  // the Sisters
  for (const s of D.sisters.stones) m[s.at[1]][s.at[0]] = TILE.sister;
  // the Mirror Court
  const C = D.court;
  m[C.sun[1]][C.sun[0]] = TILE.sunWell; m[C.eyes.court[1]][C.eyes.court[0]] = TILE.sunEye;
  C.mirrors.forEach(([x, y], i) => { m[y][x] = C.start[i] ? TILE.sunMirrorTurned : TILE.sunMirror; });
  for (const [x, y] of [[52, 4], [66, 4], [52, 14], [66, 14], [55, 8], [65, 13]]) m[y][x] = TILE.duneRuin;

  // whatever cannot be walked to is rock, so nothing is ever lost behind a ridge
  const open = (t) => t === G || t === TILE.path, seen = new Set(['2,8']), todo = [[2, 8]];
  for (let i = 0; i < todo.length; i++) for (const [a, b] of NEAR) { const x = todo[i][0] + a, y = todo[i][1] + b, k = `${x},${y}`; if (!seen.has(k) && open(m[y]?.[x])) { seen.add(k); todo.push([x, y]); } }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (open(m[y][x]) && !seen.has(`${x},${y}`)) m[y][x] = TILE.sandstone;
  return m;
}

export function vaultGrid() {
  const { w, h } = VAULT.size, V = VAULT, m = Array.from({ length: h }, () => Array(w).fill(TILE.caveWall));
  for (const [x0, y0, x1, y1] of V.rooms) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m[y][x] = TILE.caveFloor;
  for (const [x, y] of V.pillars) m[y][x] = TILE.duneRuin;
  m[V.out[1]][V.out[0]] = TILE.exit;
  m[V.sun[1]][V.sun[0]] = TILE.sunWell;
  V.mirrors.forEach(([x, y], i) => { m[y][x] = V.start[i] ? TILE.sunMirrorTurned : TILE.sunMirror; });
  for (const k of EYE_KEYS) { const [x, y] = V.eyes[k]; m[y][x] = TILE.sunEye; for (const [a, b] of V.doors[k]) m[b][a] = TILE.vaultDoor; }
  for (const k of CHEST_KEYS) { const [x, y] = V.chests[k]; m[y][x] = TILE.duneChest; }
  m[V.plaque[1]][V.plaque[0]] = TILE.sister;
  for (let x = V.heap.from; x <= V.heap.to; x++) m[V.heap.y][x] = TILE.hoard;
  return m;
}

export const DUNE_SIGNS = {
  desert: [
    { x: 22, y: 7, kind: 'post', dir: 'right', text: 'East: the old caravan road. The coach company takes no responsibility beyond this post.' },
    { x: 16, y: 11, kind: 'post', dir: 'down', text: 'South: the Ribs. Do not whistle.' },
    { x: 31, y: 6, kind: 'notice', text: 'A surveyor\'s board: "North-east, a court of mirrors: go while the sun is up. South-west, the bones, and something that minds them. South-east, three stones that cannot agree. Each keeps a bronze disc, and the Gate south of here has three round holes. I am too old to run. You look quick."' },
    { x: 36, y: 10, kind: 'post', dir: 'down', text: 'South: the Buried Gate. Someone has added: and WATER, thank heaven, beyond it to the south-west.' },
    { x: 45, y: 9, kind: 'post', dir: 'right', text: 'East: the Mirror Court.' },
    { x: 44, y: 28, kind: 'post', dir: 'right', text: 'East: the Three Sisters. Read all of them before you believe one.' },
    { x: 22, y: 32, kind: 'notice', text: 'Scratched on a plank: "Sweet water. Sit a while, it mends you. When the lamps go down in the west the sand\'s dead walk, and there is no shame in taking the coach."' },
  ],
};
