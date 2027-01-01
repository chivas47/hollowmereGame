// Roadmap 204, redrawn in 272: Mournfield's own art (data/mournfield.js). What stands (stones, mourners, lamps, walls,
// mausolea, yews) is painted in assets/sprites/graveyard.png (data/sprites.js GRAVE_SHEET, tools/sprites/graveyard.py) and
// drawn sorted with everyone by systems/graveyard.js: standing() says which pictures a tile stands up. What lies on the
// ground (plots, flagstones, open graves, railings, the soil round a foot) is tiles: code art here, which
// tools/sprites/dump_pieces.mjs copies to pieces.png. Original art.
import { T } from '../core/constants.js';
import { r } from './pixel.js';
import { rng } from '../core/random.js';
import { sheet, ready } from './sheets.js';
import { GRAVE_SHEET } from '../data/sprites.js';
import { TILE } from '../data/tiles.js';
import { cryptPart } from '../data/duskmarch.js';
import { YEW, RUIN, YARD_WALL, MOURNER, GRAVE_LAMP, OPEN_GRAVE, COURT_GATE, COURT_GATE_OPEN, TOMB, TOMB_OPEN, NAMED, MOUND, FLAGS, YARD, graveAt, inWard } from '../data/mournfield.js';

// ---- on the ground ----
const SOIL = ['#8a6a4c', '#6a4f3a', '#523c2d', '#3b2b22', '#241a15'], GRASS = ['#7a9c48', '#587838', '#3e572c'], STONE = ['#c9c4b8', '#9c968a', '#767066', '#514c45', '#34302c'];
const IRON = ['#a8acb6', '#6e717c', '#4a4c55', '#2c2d34'];
const pen = (g, x, y) => (a, b, w, h, c) => r(g, x * T + a, y * T + b, w, h, c);
const part = (f, seed = 1) => (g, x, y) => f(pen(g, x, y), rng(seed * 977 + 13));
// rows of a rounded plot: [x from, x to] by row
const heap = (y) => [y === 15 ? 4 : y === 14 ? 3 : y % 5 === 2 ? 1 : 2, y === 15 ? 12 : y === 14 ? 13 : y % 4 === 1 ? 15 : 14];
const foot = part((d, R) => {   // the worn, damp ground round whatever stands here
  d(2, 12, 12, 3, 'rgba(20,14,16,.34)'); d(4, 11, 8, 5, 'rgba(20,14,16,.22)');
  for (let i = 0; i < 5; i++) { const x = 1 + (R() * 13 | 0); d(x, 13 + i % 2, 1, 2, GRASS[i % 3]); }
}, 3);
const plots = [   // each runs up to the foot of its stone, on the tile above
  (d, R) => {   // newly filled: a ridge of turned earth, clods, the spade's marks
    for (let y = 0; y < 16; y++) { const [a, b] = heap(y); d(a, y, b - a, 1, SOIL[2]); d(a, y, 2, 1, SOIL[1]); d(b - 2, y, 2, 1, SOIL[3]); if (y < 14) { d(5, y, 5, 1, SOIL[1]); d(6, y, 2, 1, y % 3 ? SOIL[1] : SOIL[0]); } }
    d(4, 15, 8, 1, SOIL[3]);
    for (let i = 0; i < 12; i++) { const x = 3 + (R() * 9 | 0), y = 1 + (R() * 13 | 0); d(x, y, 2, 1, i % 2 ? SOIL[0] : '#a08060'); d(x, y + 1, 2, 1, SOIL[3]); }
  },
  (d, R) => {   // long healed: a low green swelling, a few flowers left on it
    for (let y = 0; y < 16; y++) { const [a, b] = heap(y); if (y < 15) d(a, y, b - a, 1, '#6a8a42'); d(a, y, 3, 1, '#8aa858'); if (y > 1) d(b - 2, y, 2, 1, GRASS[1]); }
    d(4, 15, 8, 1, GRASS[2]); d(3, 14, 10, 1, GRASS[1]);
    for (let i = 0; i < 16; i++) { const x = 3 + (R() * 10 | 0), y = 1 + (R() * 12 | 0); d(x, y, 1, 2, i % 3 ? '#8aa858' : GRASS[1]); }
    for (const [x, y, c] of [[5, 2, '#f0e6cc'], [8, 1, '#d898a8'], [10, 3, '#f0e6cc'], [7, 4, '#d898a8']]) { d(x, y, 2, 1, c); d(x, y + 1, 1, 2, GRASS[2]); }
  },
  (d, R) => {   // a stone kerb round raked gravel
    d(1, 0, 14, 16, STONE[3]); d(1, 0, 13, 15, STONE[1]); d(1, 0, 1, 15, STONE[0]); d(1, 13, 13, 1, STONE[0]); d(3, 0, 10, 13, STONE[4]); d(4, 0, 9, 13, '#7c7874');
    for (let i = 0; i < 44; i++) d(4 + (R() * 9 | 0), R() * 13 | 0, 1, 1, ['#a09c98', '#5f5b58', '#bab6ae'][i % 3]);
    d(1, 6, 2, 1, STONE[3]); d(13, 9, 1, 1, STONE[3]); d(7, 13, 1, 2, STONE[3]); d(2, 14, 3, 1, GRASS[0]); d(11, 12, 3, 1, GRASS[1]);
  },
  (d) => {   // a ledger stone laid flat over the whole of it, a cross cut down its length
    d(2, 1, 13, 15, STONE[4]); d(1, 0, 13, 14, STONE[1]); d(1, 0, 1, 14, STONE[0]); d(1, 0, 13, 1, STONE[0]); d(1, 14, 13, 1, STONE[3]); d(3, 2, 9, 1, STONE[2]); d(3, 2, 1, 10, STONE[2]); d(11, 2, 1, 10, STONE[0]); d(3, 11, 9, 1, STONE[0]);
    d(7, 3, 2, 8, STONE[3]); d(5, 5, 6, 2, STONE[3]); d(8, 3, 1, 8, STONE[4]); d(11, 12, 3, 2, GRASS[1]); d(1, 13, 3, 1, GRASS[0]);
  },
];
const openGrave = part((d, R) => {   // a pit, the soil thrown out along one side, a spade left standing in it
  for (let y = 0; y < 16; y++) { const a = 1 + (y % 3 === 0), b = 15 - (y % 4 === 1); d(a, y, b - a, 1, SOIL[2]); d(a, y, 1, 1, SOIL[1]); }
  d(3, 2, 8, 12, '#0b0808'); d(3, 2, 8, 3, SOIL[3]); d(3, 4, 8, 1, SOIL[4]); d(3, 2, 1, 12, SOIL[4]); d(4, 12, 6, 1, '#2a1e18'); d(2, 1, 9, 1, SOIL[0]);
  for (let y = 3; y < 14; y++) { d(11, y, 4, 1, SOIL[y % 3 ? 1 : 2]); d(14, y, 1, 1, SOIL[3]); }
  for (let i = 0; i < 7; i++) d(11 + (R() * 3 | 0), 3 + (R() * 10 | 0), 1, 1, SOIL[0]);
  d(12, 1, 1, 8, '#a5753f'); d(11, 0, 3, 1, '#c89a68'); d(11, 8, 3, 3, IRON[1]); d(11, 8, 1, 3, IRON[0]);
}, 5);
// Old flagstones. mask: which sides meet other ground (1 up, 2 down, 4 left, 8 right): there the edge is broken away.
const flagstones = (d, R, mask, v) => {
  d(0, 0, 16, 16, '#3f3b36');
  const slab = (x, y, w, h, c) => { d(x, y, w, h, c); d(x, y, w, 1, '#9a9486'); d(x, y, 1, h, '#8a8478'); d(x, y + h - 1, w, 1, '#5a564e'); };
  const tones = ['#7a7468', '#6e695f', '#837c6e', '#747067'];
  if (v % 2) { slab(1, 1, 7, 6, tones[v]); slab(9, 1, 7, 9, tones[(v + 1) % 4]); slab(1, 8, 7, 8, tones[(v + 2) % 4]); slab(9, 11, 7, 5, tones[(v + 3) % 4]); }
  else { slab(1, 1, 10, 7, tones[v]); slab(12, 1, 4, 7, tones[(v + 1) % 4]); slab(1, 9, 5, 7, tones[(v + 2) % 4]); slab(7, 9, 9, 7, tones[(v + 3) % 4]); }
  for (let i = 0; i < 3; i++) { d(R() * 14 | 0, i % 2 ? 7 + v % 2 : 15, 2, 1, GRASS[i % 3]); d(2 + (R() * 11 | 0), 2 + (R() * 12 | 0), 1, 1, '#57534a'); }
  if (v === 2) { d(4, 2, 1, 3, '#4a463f'); d(5, 4, 1, 3, '#4a463f'); }
};
const BITE = [2, 2, 3, 3, 3, 1, 1, 1, 0, 0, 2, 2, 2, 1, 1, 1];   // how far an edge is broken in, px by px
const flagTile = (mask, v) => (g, x, y) => {
  flagstones(pen(g, x, y), rng(v * 311 + 7), mask, v);
  const X = x * T, Y = y * T, gone = (a, b, w, h) => g.clearRect(X + a, Y + b, w, h);   // the ground shows there
  for (let i = 0; i < 16; i++) {
    if (mask & 1) gone(i, 0, 1, BITE[i]); if (mask & 2) gone(i, 16 - BITE[(i + 5) % 16], 1, BITE[(i + 5) % 16]);
    if (mask & 4) gone(0, i, BITE[(i + 9) % 16], 1); if (mask & 8) gone(16 - BITE[(i + 3) % 16], i, BITE[(i + 3) % 16], 1);
  }
};
// The railing, by the sides it runs to: spears between two rails across; end on going back; a post where it turns or ends.
const across = (a, b) => (d) => {
  d(a, 14, b - a, 1, 'rgba(0,0,0,.28)'); d(a, 5, b - a, 1, IRON[0]); d(a, 6, b - a, 1, IRON[2]); d(a, 11, b - a, 1, IRON[1]); d(a, 12, b - a, 1, IRON[3]);
  for (let x = 2; x < 16; x += 4) if (x >= a && x < b) { d(x, 1, 1, 13, IRON[1]); d(x + 1, 2, 1, 12, IRON[3]); d(x, 0, 1, 1, IRON[0]); d(x - 1, 2, 3, 1, IRON[0]); d(x, 8, 1, 1, '#8a5a3a'); }
};
const along = (a, b) => (d) => {
  d(9, a, 2, b - a, 'rgba(0,0,0,.28)'); d(6, a, 3, b - a, IRON[3]); d(7, a, 1, b - a, IRON[2]);
  for (let y = a; y < b; y += 4) { d(7, y, 1, 3, IRON[1]); d(6, y + 1, 3, 1, IRON[0]); d(7, y, 1, 1, '#d4d8e0'); }
};
const post = (d) => { d(4, 14, 8, 1, 'rgba(0,0,0,.3)'); d(5, 1, 5, 13, IRON[3]); d(6, 2, 3, 11, IRON[2]); d(6, 2, 1, 11, IRON[0]); d(5, 3, 5, 1, IRON[1]); d(5, 12, 5, 2, IRON[1]); d(6, 0, 3, 2, IRON[0]); };
export const railParts = ({ up, down, left, right }) => {
  const out = [...(up ? ['railUp'] : []), ...(down ? ['railDown'] : []), ...(left || (!right && !up && !down) ? ['railLeft'] : []), ...(right || (!left && !up && !down) ? ['railRight'] : [])];
  return (left && right && !up && !down) || (up && down && !left && !right) ? out : [...out, 'railPost'];
};
// Every piece with a name of its own in pieces.png (data/sprites.js PIECES_SHEET), and which of them a tile is made of.
export const YARD_PARTS = {
  ...Object.fromEntries(plots.map((f, i) => [`mound${i}`, part(f, i + 11)])),
  ...Object.fromEntries([0, 1, 2, 3].map((v) => [`flags${v}`, flagTile(0, v)])), ...Object.fromEntries(Array.from({ length: 15 }, (_, i) => [`flagsEdge${i + 1}`, flagTile(i + 1, i % 4)])),
  railUp: part(along(0, 8)), railDown: part(along(8, 16)), railLeft: part(across(0, 8)), railRight: part(across(8, 16)), railPost: part(post),
};
export const YARD_PICK = {   // (x, y, j): j, which of its four neighbours are the same
  [MOUND]: (x, y) => [`mound${graveAt(x, y - 1).plot}`],
  [FLAGS]: (x, y, j) => { const m = (j.up ? 0 : 1) + (j.down ? 0 : 2) + (j.left ? 0 : 4) + (j.right ? 0 : 8); return [m ? `flagsEdge${m}` : `flags${(((x * 7 + y * 13) ^ (x * y)) >>> 0) % 4}`]; },
  [TILE.railing]: (x, y, j) => railParts(j),
};
const joined = (t) => (g, x, y, p) => { const at = (a, b) => p?.grid?.[b]?.[a] === t; for (const n of YARD_PICK[t](x, y, { up: at(x, y - 1), down: at(x, y + 1), left: at(x - 1, y), right: at(x + 1, y) })) YARD_PARTS[n](g, x, y); };
export const YARD_ART = { ...Object.fromEntries([YEW, RUIN, YARD_WALL, MOURNER, GRAVE_LAMP, COURT_GATE, COURT_GATE_OPEN, TOMB, TOMB_OPEN, NAMED, TILE.headstone].map((t) => [t, foot])),
  [OPEN_GRAVE]: openGrave, ...Object.fromEntries([MOUND, FLAGS, TILE.railing].map((t) => [t, joined(t)])) };

// 427: winter on what lies here. It is laid over the tile however that was drawn (from pieces.png or in code, render/tiles.js
// drawProp), so new art for a plot or a flagstone is snowed on without a second picture.
const SNOW = ['#b9c8d4', '#d3dfe7', '#e6eef2', '#f6fafc'];
const drift = (d, x, y, w, h) => { d(x + 1, y, w - 2, h, SNOW[2]); d(x, y + 1, w, h - 2, SNOW[2]); d(x + 1, y, w - 2, 1, SNOW[3]); d(x + 1, y + h - 1, w - 2, 1, SNOW[1]); };
const veil = (a) => `rgba(222,232,240,${a})`;
const SNOWED_PLOT = [
  (d, R) => {   // new earth: the clods still show through it
    for (let y = 0; y < 15; y++) { const [a, b] = heap(y), n = b - a; d(a, y, n, 1, SNOW[2]); d(a, y, 3, 1, SNOW[3]); d(b - 2, y, 2, 1, SNOW[0]); }
    for (let i = 0; i < 7; i++) { const x = 3 + (R() * 7 | 0), y = 1 + (R() * 11 | 0); d(x, y, 2, 2, SOIL[1]); d(x, y, 2, 1, SOIL[0]); }
  },
  (d, R) => {   // healed: a smooth white swelling, a few blades through it
    for (let y = 0; y < 16; y++) { const [a, b] = heap(y); d(a, y, b - a, 1, SNOW[y > 13 ? 1 : 2]); d(a, y, 3, 1, SNOW[3]); d(b - 2, y, 2, 1, SNOW[0]); }
    for (let i = 0; i < 4; i++) d(4 + (R() * 8 | 0), 3 + (R() * 9 | 0), 1, 2, '#8a8a62');
  },
  (d, R) => {   // the kerb's bed filled level, a cap along the kerb
    d(4, 0, 9, 13, SNOW[2]); d(4, 0, 1, 13, SNOW[1]); d(1, 0, 2, 14, SNOW[3]); d(13, 0, 1, 14, SNOW[2]); d(1, 13, 13, 1, SNOW[3]);
    for (let i = 0; i < 7; i++) d(5 + (R() * 7 | 0), 1 + (R() * 11 | 0), 1, 1, i % 2 ? SNOW[3] : '#a09c98');
  },
  (d) => {   // the ledger: thin over the stone, its cross still to be read
    d(1, 0, 13, 14, veil(0.5)); drift(d, 1, 0, 5, 4); drift(d, 9, 8, 5, 6); drift(d, 1, 9, 5, 5); d(10, 0, 4, 3, SNOW[2]);
  },
];
const snowedFlags = (d, R) => {   // trodden thin on the faces, lying in the joints and in drifts between
  d(0, 0, 16, 16, veil(0.55));
  for (let i = 0; i < 4; i++) { const w = 4 + (R() * 7 | 0), h = 3 + (R() * 3 | 0); drift(d, R() * (17 - w) | 0, R() * (17 - h) | 0, w, h); }
};
const SNOWED = {
  [MOUND]: (x, y) => part(SNOWED_PLOT[graveAt(x, y - 1).plot], 7),
  [FLAGS]: (x, y) => part(snowedFlags, 1 + ((x * 31 + y * 17) & 63)),
  [OPEN_GRAVE]: () => part((d) => { d(1, 0, 10, 2, SNOW[2]); d(1, 0, 10, 1, SNOW[3]); d(1, 2, 2, 12, SNOW[2]); d(2, 14, 9, 2, SNOW[1]); d(12, 3, 3, 4, SNOW[2]); d(12, 3, 2, 1, SNOW[3]); d(13, 9, 2, 4, SNOW[1]); }),
};
export const laySnow = (g, t, x, y) => SNOWED[t]?.(x, y)(g, x, y);

// ---- what stands ----
const spot = (x, y, n) => (Math.imul(x * 374761 + y * 668265 + 11, 1274126177) >>> 8) % n;
const FACES = { north: ['N', false], south: ['S', false], east: ['E', false], west: ['E', true] };   // west is east turned over
// A wall's pictures: the run going back first, the run across over its near end, so corners and ends need none of their own.
function wall(g, x, y, same, names) {
  const at = (a, b) => same.includes(g[b]?.[a]), up = at(x, y - 1), side = at(x - 1, y) || at(x + 1, y);
  return [...(up || (at(x, y + 1) && !side) ? [names.along] : []), ...(side || (!up && !at(x, y + 1)) ? [names.across] : [])];
}
const STANDS = {
  [TILE.headstone]: (x, y) => [graveAt(x, y).stone], [NAMED]: () => ['named'], [YEW]: (x, y) => [`yew${spot(x, y, 4)}`],
  [GRAVE_LAMP]: (x, y, g, now) => [now.lit ? 'lampLit' : 'lamp'], [TOMB]: () => ['tomb'], [TOMB_OPEN]: () => ['tombOpen'],
  [COURT_GATE]: (x) => [x === YARD.gate[0][0] ? 'gateL' : 'gateR'], [COURT_GATE_OPEN]: (x) => [x === YARD.gate[0][0] ? 'gateOpenL' : 'gateOpenR'],
  [YARD_WALL]: (x, y, g) => wall(g, x, y, [YARD_WALL, COURT_GATE, COURT_GATE_OPEN], { along: `wallV${spot(x, y, 2)}`, across: `wallA${spot(x, y, 3)}` }),
  // the chapel: its north wall keeps its windows, the south one has come down furthest
  [RUIN]: (x, y, g) => wall(g, x, y, [RUIN], { along: `ruinV${Math.max(0, Math.min(3, Math.round(3 - (y - 20) / 6 + Math.sin(y * 1.3))))}`, across: `ruinA${y > 30 ? spot(x, y, 3) : x % 4 === 1 ? 4 + spot(x, y, 2) : 1 + spot(x, y, 3)}` }),
  [TILE.cryptFront]: (x, y, g) => { const k = cryptPart(x, y), door = [-1, 1].some((d) => [TILE.cryptDoor, TILE.cryptDoorOpen].includes(g[y][x + d])); return [`crypt${k === 'C' && door ? 'M' : k}`]; }, [TILE.cryptDoor]: () => ['cryptDoor'], [TILE.cryptDoorOpen]: () => ['cryptDoorOpen'],
  [TILE.rock]: (x, y) => (inWard('chapel', x, y) ? [`pillar${spot(x, y, 3)}`] : null),
  [MOURNER]: (x, y, g, now) => { const m = YARD.mourners.findIndex((q) => q.x === x && q.y === y), [side, flip] = FACES[now.sides[m]]; return [`${YARD.mourners[m].who.split(' ')[1]}${side}`, flip]; },
};
// The pictures the tile at x, y stands up (names in GRAVE_SHEET), bottom first, or null. now: { lit: the lamps are, sides: where each mourner looks }.
export function standing(g, x, y, now) {
  const t = g[y]?.[x], list = STANDS[t]?.(x, y, g, now);
  return list ? { names: list.filter((n) => typeof n === 'string'), flip: list.includes(true) } : null;
}
// What it hides behind it, in tiles above its own; how wide it stands, for its shadow (none for what is a wall).
export const TALL = { [YEW]: 3, [RUIN]: 2, [MOURNER]: 2, [YARD_WALL]: 1, [COURT_GATE]: 1, [COURT_GATE_OPEN]: 1, [NAMED]: 1, [TILE.cryptFront]: 2, [TILE.cryptDoor]: 2, [TILE.cryptDoorOpen]: 2, [TILE.headstone]: 1, [TOMB]: 1, [TOMB_OPEN]: 1, [TILE.rock]: 2 };
export const CASTS = { [YEW]: 'yew', [MOURNER]: 'statue', [TILE.headstone]: 'gravestone', [NAMED]: 'gravestone', [GRAVE_LAMP]: 'lampPost', [TOMB]: 'gravestone', [TOMB_OPEN]: 'gravestone' };
export function drawStanding(c, x, y, { names, flip }, snow, shake = 0) {
  if (!ready(GRAVE_SHEET.sheet)) return;
  const { w, h, dx, dy } = GRAVE_SHEET, img = sheet(GRAVE_SHEET.sheet).img, X = x * T - dx + shake, Y = y * T - dy;
  for (const n of names) {
    const sx = GRAVE_SHEET.names.indexOf(n) * w, sy = snow ? h : 0;
    if (!flip) { c.drawImage(img, sx, sy, w, h, X, Y, w, h); continue; }
    c.save(); c.translate(X + w, Y); c.scale(-1, 1); c.drawImage(img, sx, sy, w, h, 0, 0, w, h); c.restore();
  }
}
