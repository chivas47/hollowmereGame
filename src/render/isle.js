// 272: the island's own art (data/isle.js), on isle.png. What lies on the ground as tiles (render/tiles.js PROP_ART), what
// stands in the sea (render/shore.js SHORE_ART), and what stands taller than its tile, drawn sorted with everyone
// (systems/isle.js): the jungle (render/jungle.js), the court, the stone birds, the great fig, the falls, the landing's
// old stones, the camp, the dig.
import { T } from '../core/constants.js';
import { Brush } from './brush.js';
import { r, rng, hash } from './pixel.js';
import { leaf, limb, facets, lump, blocks } from './shapes.js';
import { PLANTS, growthOf } from './jungle.js';
import { TILE } from '../data/tiles.js';
import { CHIMES } from '../data/nuts.js';
import { DECOR_WIDE, GARDEN } from '../data/isle.js';
import { ISLE_SHEET } from '../data/sprites.js';
import { ready, sheet } from './sheets.js';

const S = ['#3a3a38', '#5b5a54', '#7e7a6e', '#a39d8b', '#c9c2ac', '#e2dcc6'], MOSS = ['#244a2c', '#3f7038', '#659a48', '#94bf62'], WOOD = ['#4a3020', '#7a5434', '#a47a4c', '#c8a070'], THATCH = ['#7a5e2c', '#a88440', '#cfae60', '#e8d08c'];
const LAVA = ['#2a2226', '#40343a', '#5a484a', '#78605a', '#98806e'], BARK = ['#33261c', '#5a4632', '#80684c', '#a88c68'], CANVAS = ['#8a7a54', '#c8b48a', '#ece0bc', '#fbf4dc'];
const IRONISH = ['#33363e', '#4e535e', '#7c8290'];
const FOAM = 'rgba(232,246,250,.8)';
// Every picture by name: its size and how code draws it. The game shows isle.png (data/sprites.js ISLE_SHEET), which is
// the one to paint; this art is what it was made from (tools/sprites/isle.mjs) and what shows until it has loaded.
export const ISLE_FRAMES = {};
const art = (name, w, h, draw, line = true) => { ISLE_FRAMES[name] = { w, h, brush() { const b = new Brush(w, h); draw(b); return line ? b.outline() : b; } }; };
const stamps = new Map();
// Draws a picture (or `rows` [from, tall] of it) with its top left at (X, Y); flip: mirrored in place.
function put(c, name, X, Y, [from, tall] = [0, ISLE_FRAMES[name].h], flip = false) {
  const f = ISLE_FRAMES[name], A = ISLE_SHEET;
  if (flip) { c.save(); c.translate(X * 2 + f.w, 0); c.scale(-1, 1); put(c, name, X, Y, [from, tall]); c.restore(); return; }
  if (ready(A.sheet)) { const [sx, sy] = A.frames[name]; c.drawImage(sheet(A.sheet).img, sx, sy + from, f.w, tall, X, Y + from, f.w, tall); return; }
  let cv = stamps.get(name);
  if (!cv) { cv = Object.assign(document.createElement('canvas'), { width: f.w, height: f.h }); f.brush().paint(cv.getContext('2d'), 0, 0); stamps.set(name, cv); }
  c.drawImage(cv, 0, from, f.w, tall, X, Y + from, f.w, tall);
}
const moss = (b, list, seed = 3) => { const m = new Brush(b.w, b.h).leaves(list, MOSS, seed); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (m.at(x, y) && b.at(x, y)) b.dot(x, y, m.at(x, y)); return b; };   // only where there is stone under it

// ---- in the sea ----
art('perch', 20, 24, (b) => { limb(b, [[10, 21], [10, 3]], 2.4, 2, BARK, 4); b.r(1, 4, 18, 3, WOOD[1]).r(1, 4, 18, 1, WOOD[3]).r(1, 6, 18, 1, WOOD[0]).r(8, 11, 5, 1, '#e0d0a8').r(8, 13, 5, 1, '#c2a46a').r(15, 7, 1, 2, '#c2a46a').ball(15.5, 11, 2, 2.4, ['#8a6420', '#c8983a', '#f0cc6a']).r(7, 18, 6, 2, MOSS[1]).r(8, 17, 3, 1, MOSS[2]).r(5, 21, 11, 1, FOAM); }, false);
for (let v = 0; v < 3; v++) {
  const w = [15, 13, 14][v], h = [9, 8, 10][v];
  art(`stone${v}`, 18, 16, (b) => {
    b.ball(9, 11, w / 2 + 1, h / 2 + 0.5, ['rgba(8,28,58,.4)']);
    facets(b, [0, 1, 17, 14], lump(9, 8, w / 2, h / 2, v + 4, 0.14), S.slice(1), { seed: v + 2, size: 7, bias: 0.6 });
    for (let x = 1; x < 17; x++) { let y = 15; while (y > 0 && !b.at(x, y)?.startsWith('#')) y--; if (y) b.dot(x, y, MOSS[0]).dot(x, y - 1, x % 3 ? MOSS[1] : b.at(x, y - 1)).dot(x, y + 1, FOAM); }
    b.dots([[6 + v, 6], [11 - v, 8]], '#efe8d8');
  }, false);
}
// Under the tide: a paler shape in the water, a swirl over it.
art('stonewet', 18, 16, (b) => b.ball(9, 9, 7, 4.4, ['rgba(24,60,84,.35)']).ball(9, 8, 5.4, 3, ['rgba(130,160,156,.3)']).r(4, 5, 5, 1, 'rgba(232,246,250,.45)').r(10, 11, 4, 1, 'rgba(232,246,250,.3)'), false);
const perch = (g, x, y) => put(g, 'perch', x * T - 2, y * T - 7);
const step = (wet) => (g, x, y) => { const R = rng(x * 71 + y * 13); put(g, wet ? 'stonewet' : `stone${x % 3}`, x * T - 1, y * T + (R() * 3 | 0) - 1); };
export const ISLE_SHORE = { [TILE.parrotPerch]: perch, [TILE.tideStone]: step(false), [TILE.tideStoneWet]: step(true) };

// ---- on the ground ----
const at = (f) => (g, x, y, p) => f((a, b, w, h, c) => r(g, x * T + a, y * T + b, w, h, c), rng(x * 193 + y * 401 + 9), x, y, p);
const bare = at(() => {});   // the standing picture is all there is
export const ISLE_ART = {
  [TILE.pilotWall]: bare, [TILE.pilotGate]: bare, [TILE.pilotCache]: bare, [TILE.pilotStone]: bare, [TILE.isleDecor]: bare, [TILE.fallsCliff]: bare,
  [TILE.peakMouth]: bare, [TILE.basin]: bare, [TILE.stoneLantern]: bare, [TILE.islandTrader]: bare, [TILE.shell]: (g, x, y) => put(g, `shell${Math.max(0, CHIMES.findIndex(([a, b]) => a === x && b === y))}`, x * T - 1, y * T - 4),
  [TILE.pilotGateOpen]: at((d) => { d(0, 0, 2, 14, S[0]); d(14, 0, 2, 14, S[0]); d(0, 0, 1, 14, S[3]); d(15, 0, 1, 14, S[2]); d(2, 0, 12, 3, 'rgba(0,0,0,.28)'); }),
  [TILE.roostFig]: at((d) => { d(-10, 11, 36, 5, 'rgba(0,0,0,.2)'); }),
  [TILE.isleCamp]: at((d, R) => { for (let i = 0; i < 4; i++) d(R() * 13 | 0, R() * 14 | 0, 3, 1, 'rgba(150,120,70,.35)'); }),
};

// ---- the jungle ----
for (const [name, [w, h, draw]] of Object.entries(PLANTS)) art(name, w, h, draw);
// The plant on a tree tile; lean: px its top is pushed by the wind.
export function drawGrowth(c, map, x, y, lean = 0) {
  const { name, dx, flip } = growthOf(map, x, y), { w, h } = ISLE_FRAMES[name], X = x * T + 8 - w / 2 + dx, Y = y * T + 17 - h, cut = Math.round(h * 0.6);
  put(c, name, X, Y, [cut, h - cut], flip); put(c, name, X + lean, Y, [0, cut], flip);
}

// ---- the old garden at the landing ----
// The pilots' vegetable beds, long gone to grass (data/isle.js GARDEN): all of it lies on the ground, so it can be tilled,
// built on and walked over as before, and a turned tile's soil covers it.
const TURF = ['#4f7a34', '#618a3a', '#83b04e', '#a3cb64'], EDGE = [S[1], S[2], S[3], S[4], S[5]];
const furrows = (b, seed) => { const R = rng(seed * 71 + 5); for (const y of [3, 8, 13]) for (let x = 0; x < 16;) { const w = 2 + (R() * 4 | 0); if (R() < 0.72) b.r(x, y, Math.min(w, 16 - x), 1, TURF[1]).r(x, y - 1, Math.min(w, 16 - x), 1, TURF[2]); x += w + (R() * 2 | 0); } };
const BEDS = {
  plain() {},
  sprouts(b) { for (const [x, y] of [[3, 6], [10, 5], [6, 12], [13, 11]]) b.r(x, y, 1, 3, TURF[0]).dots([[x - 1, y - 1], [x + 1, y - 1]], TURF[3]).dots([[x - 2, y - 2], [x + 2, y - 2]], TURF[2]); },
  vine(b) { let y = 9; for (let x = 0; x < 16; x++) { y = 8 + Math.round(Math.sin(x * 0.6) * 3); b.dot(x, y, '#3f6a30'); if (x % 4 === 1) b.r(x - 1, y - 3, 4, 3, '#3f7a34').r(x - 1, y - 3, 3, 1, '#6aa648').dot(x, y - 2, '#8cc860'); } b.r(9, 4, 3, 3, '#e8b83a').dot(10, 5, '#fff0a8').dot(11, 6, '#b8801e'); },
  clover(b) { for (const [x, y] of [[2, 4], [7, 2], [12, 5], [4, 10], [9, 9], [13, 12], [6, 13]]) b.r(x, y, 2, 2, '#4f8a3c').dot(x - 1, y + 1, '#3f6f30').dot(x + 2, y + 1, '#3f6f30').dot(x, y, '#8cc06a'); for (const [x, y] of [[5, 6], [11, 11]]) b.r(x, y, 2, 2, '#f4ead2').dot(x + 1, y + 1, '#d0bfa0'); },
  weeds(b) { for (const [x, y] of [[4, 8], [11, 13]]) for (const [a, h] of [[-3, 3], [-1, 5], [1, 6], [3, 3]]) b.line(x, y, x + a, y - h, a % 3 ? TURF[0] : TURF[1]).dot(x + a, y - h, TURF[3]); },
  blooms(b) { for (const [x, y, c, d] of [[4, 5, '#ee86c0', '#fff0b0'], [11, 4, '#f4ead2', '#e9b44c'], [7, 11, '#e2707a', '#ffe08a'], [13, 11, '#ee86c0', '#fff0b0']]) b.r(x, y + 1, 1, 3, TURF[0]).r(x - 1, y, 3, 1, c).r(x, y - 1, 1, 3, c).dot(x, y, d).dot(x + 1, y + 3, TURF[3]); },
};
Object.entries(BEDS).forEach(([k, draw], i) => art(`bed_${k}`, 16, 16, (b) => { furrows(b, i + 1); draw(b); }, false));
// Its edging, stones set on end and mostly still there: along a side (h, v) and the post at a corner; the stones of its path.
const kerb = (b, x, y, w, h, seed) => { b.r(x, y, w, h, EDGE[3]).r(x, y, w, 1, EDGE[4]).r(x, y + h - 1, w, 1, EDGE[2]).r(x + w - 1, y, 1, h, EDGE[2]).dot(x + (seed % w), y + 1, EDGE[2]); if (seed % 3 === 0) b.r(x, y, 2, 1, MOSS[2]).dot(x, y + 1, MOSS[1]); };
for (const i of [0, 1, 2]) {
  art(`edgeh${i}`, 16, 6, (b) => [[1, 4], [7, 4], [12, 3]].forEach(([x, w], n) => { if ((i * 3 + n) % 4 !== 1) kerb(b, x, 1 + ((i + n) % 2), w, 3, i * 3 + n); }));
  art(`edgev${i}`, 6, 16, (b) => [[1, 3], [6, 4], [12, 3]].forEach(([y, h], n) => { if ((i * 3 + n) % 4 !== 2) kerb(b, 1 + ((i + n) % 2), y, 3, h, i * 3 + n + 1); }));
  art(`step${i}`, 16, 16, (b) => {
    for (const [x, y, rx, ry] of [[[5, 5, 4, 3], [11, 11, 4, 3]], [[10, 4, 4.4, 2.8], [5, 11, 3.8, 3.2]], [[7, 4, 4.6, 3], [9, 12, 4.4, 2.8]]][i]) { b.ball(x, y + 0.6, rx, ry, [EDGE[0], EDGE[1], EDGE[1]]).ball(x, y, rx, ry - 0.4, [EDGE[2], EDGE[3], EDGE[4]]); b.dot(x + 1, y + 1, EDGE[1]).dot(x - 2, y, EDGE[2]); }
  });
  // where grass meets the beach: blades hanging over the sand, so no lawn ends in a ruled line
  art(`brink${i}`, 16, 7, (b) => { const R = rng(i * 37 + 11); for (let x = 0; x < 16; x++) { const h = 1 + Math.round(1.6 + Math.sin(x * 0.785 + i * 2) * 1.2 + R() * 1.6); b.r(x, 0, 1, h, x % 3 ? TURF[1] : TURF[2]).dot(x, h, TURF[0]); if (R() < 0.2) b.dot(x, h - 1, TURF[3]); } }, false);
}
art('edgepost', 9, 11, (b) => { b.r(1, 2, 7, 8, S[2]).r(1, 2, 2, 8, S[3]).r(6, 3, 2, 7, S[1]).r(1, 1, 7, 2, S[4]).r(2, 1, 4, 1, S[5]); moss(b, [[2, 2, 2.4], [6, 9, 2]], 9); });
const pick = (x, y, n, s = 0) => (hash(x, y, 273 + s) * n) | 0;
// What lies on the ground of tile (x, y) of a map with `palms`, over its grass or sand and under everything else.
export function drawGround(g, mapId, map, x, y) {
  const t = map.grid[y][x], X = x * T, Y = y * T, at = (a, b) => map.grid[y + b]?.[x + a];
  if (t === TILE.sand && !map.dry && at(0, -1) === TILE.grass) put(g, `brink${pick(x, y, 3)}`, X, Y);
  if (t !== TILE.grass || GARDEN.map !== mapId) return;
  if (GARDEN.steps.some(([a, b]) => a === x && b === y)) { put(g, `step${(x + y) % 3}`, X, Y); return; }
  const bed = GARDEN.beds.findIndex(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
  if (bed >= 0) put(g, `bed_${GARDEN.sown[pick(x, y, GARDEN.sown.length, bed)]}`, X, Y);
  // the edging lies on the tiles round a bed, so it is still there when the whole bed is turned
  for (const [x0, y0, x1, y1] of GARDEN.beds) {
    const inX = x >= x0 && x <= x1, inY = y >= y0 && y <= y1, i = pick(x, y, 4, 2);
    if (i < 3 && inX && y === y0 - 1) put(g, `edgeh${i}`, X, Y + 9);
    if (i < 3 && inX && y === y1 + 1) put(g, `edgeh${i}`, X, Y);
    if (i < 3 && inY && x === x0 - 1) put(g, `edgev${i}`, X + 10, Y);
    if (i < 3 && inY && x === x1 + 1) put(g, `edgev${i}`, X, Y);
    if ((x === x0 - 1 || x === x1 + 1) && (y === y0 - 1 || y === y1 + 1)) put(g, 'edgepost', x < x0 ? X + 8 : X - 1, y < y0 ? Y + 5 : Y - 3);
  }
}

// The shade under it, over the ground of a tree tile: deep in the middle, ragged where the open begins.
export function drawJungleFloor(g, map, x, y) {
  const R = rng(x * 57 + y * 911), wild = (a, b) => { const t = map.grid[y + b]?.[x + a]; return t === undefined || t === TILE.tree || t === TILE.fallsCliff; };
  const X = x * T, Y = y * T, up = wild(0, -1), down = wild(0, 1), left = wild(-1, 0), right = wild(1, 0);
  for (let j = 0; j < T; j += 2) { const a = left ? 0 : 1 + (R() * 4 | 0), b = right ? 0 : 1 + (R() * 4 | 0); if ((!up && j < 4) || (!down && j > 11 + R() * 4)) continue; r(g, X + a, Y + j, T - a - b, 2, 'rgba(10,38,28,.62)'); }
}

// ---- the Pilots' Court ----
// A block of its wall, 30 px tall; where the wall runs on towards you, only its broad top shows.
const ends = (left, right) => `${left ? 'l' : ''}${right ? 'r' : ''}`;
for (let v = 0; v < 4; v++) for (const left of [false, true]) for (const right of [false, true]) {
  const x0 = left ? 0 : 1, w = (right ? 18 : 17) - x0;
  art(`wall${v}${ends(left, right)}`, 18, 32, (b) => {
    const top = v === 3 ? 6 : 1;
    blocks(b, x0, top + 7, w, 31 - top - 7, S.slice(1), { seed: v * 3 + 2, course: 6, long: 10 });
    b.r(x0, top, w, 7, S[4]).r(x0, top, w, 1, S[5]).r(x0, top + 5, w, 1, S[3]).r(x0, top + 6, w, 1, S[2]).r(x0, top + 7, w, 1, S[0]);   // the coping
    b.r(5 + v * 3, top + 1, 1, 5, S[2]).dots([[3 + v, top + 3], [12 - v, top + 2]], S[3]);
    if (!left) b.r(x0, top, 1, 31 - top, S[4]); if (!right) b.r(x0 + w - 1, top + 1, 1, 30 - top, S[1]);
    if (v === 1) b.r(5, 16, 8, 8, S[1]).r(5, 16, 8, 1, S[0]).r(7, 18, 4, 3, S[3]).r(10, 17, 2, 2, S[3]).dot(12, 18, S[4]).r(6, 20, 3, 1, S[3]);   // a bird cut in it
    moss(b, [[3 + v * 4, top + 2, 4], [15 - v * 3, 28, 4], [6 + v * 2, top + 8, 2.6]], v + 3);
    if (v !== 1) { const x = 4 + v * 4; for (let y = top + 6; y < 20 + v * 2; y++) { b.dot(x + (y % 5 > 2 ? 1 : 0), y, MOSS[1]); if (y % 3 === 0) b.dot(x - 1, y, MOSS[2]).dot(x + 2, y + 1, MOSS[2]); } }   // a creeper
  });
  if (v < 3) art(`wtop${v}${ends(left, right)}`, 18, 20, (b) => {
    b.r(x0, 0, w, 20, S[4]); for (const y of [v * 5 + 2, (v * 5 + 12) % 20]) b.r(x0, y, w, 1, S[2]).r(x0, y + 1, w, 1, S[5]);
    if (!left) b.r(x0, 0, 1, 20, S[5]).r(x0 + 1, 0, 1, 20, S[5]); if (!right) b.r(x0 + w - 2, 0, 2, 20, S[2]);
    b.dots([[6, 6 + v], [11, 15 - v], [8, 13]], S[3]); moss(b, [[v * 7 + 2, 9 + v * 3, 3.6]], v + 9);
  }, false);
}
export function drawCourtWall(c, x, y, { left, right, down }) {
  const k = x * 7 + y * 11;
  if (down) put(c, `wtop${k % 3}${ends(left, right)}`, x * T - 1, y * T - 16); else put(c, `wall${k % 4}${ends(left, right)}`, x * T - 1, y * T - 16);
}
// The gate: a carved slab with four bird-shaped lamps, `lit` of them shining.
const LAMPS = [[4, 9], [12, 9], [4, 19], [12, 19]];
art('gate', 20, 34, (b) => {
  blocks(b, 0, 3, 20, 31, S.slice(1), { seed: 8, course: 7, long: 6 }); b.r(0, 0, 20, 4, S[4]).r(0, 0, 20, 1, S[5]).r(0, 4, 20, 1, S[1]);   // posts and lintel
  b.r(2, 6, 16, 27, S[0]).r(3, 7, 14, 26, S[2]).r(3, 7, 14, 1, S[3]).r(9, 7, 1, 26, S[0]).r(10, 7, 1, 26, S[3]);
  for (const [x, y] of LAMPS) b.r(x - 1, y - 1, 6, 8, S[1]).r(x, y, 4, 6, S[0]).r(x + 1, y + 1, 2, 3, '#4e4b44').dot(x + (x > 9 ? 3 : 0), y + 1, S[2]).r(x + 1, y + 4, 2, 1, S[1]);
  b.ball(10, 2, 3, 2, S.slice(2)).r(6, 2, 8, 1, S[5]); moss(b, [[2, 4, 4], [18, 30, 4]], 5);
}, false);
art('gatelamp', 6, 8, (b) => b.r(0, 0, 6, 8, '#7a5a20').r(1, 1, 4, 6, S[0]).r(2, 2, 2, 3, '#ffd86a').dots([[1, 2], [4, 2]], '#fff2b8').dot(2, 2, '#fff8dc').r(2, 5, 2, 1, '#e8a03a'), false);
export function drawCourtGate(c, x, y, lit) {
  put(c, 'gate', x * T - 2, y * T - 18);
  LAMPS.slice(0, lit).forEach(([a, b]) => put(c, 'gatelamp', x * T - 3 + a, y * T - 19 + b));
}
// The chest on its two steps, a stone wing either side.
for (const open of [false, true]) art(open ? 'chestopen' : 'chest', 40, 36, (b) => {
  b.r(2, 27, 36, 7, S[2]).r(2, 27, 36, 2, S[4]).r(2, 33, 36, 1, S[1]).r(7, 22, 26, 6, S[3]).r(7, 22, 26, 2, S[5]).r(7, 27, 26, 1, S[1]); for (const x of [11, 21, 30]) b.r(x, 29, 1, 4, S[1]);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) leaf(b, [20 + s * 8, 23], [20 + s * (15 - i), 17 - i * 3], [20 + s * (18 - i * 2), 9 - i * 2], 2, [S[1], S[2], S[3], S[4], S[5]]);
  const G = ['#8a6420', '#c8983a', '#f0cc6a'], y = 10;
  b.r(12, y, 16, 15, WOOD[0]).r(13, y + 6, 14, 8, WOOD[1]).r(13, y + 10, 14, 1, WOOD[0]).r(13, y + 7, 14, 1, WOOD[2]);
  if (open) b.r(12, y - 3, 16, 6, WOOD[0]).r(13, y - 2, 14, 4, WOOD[1]).r(13, y - 2, 14, 1, WOOD[3]).r(13, y + 3, 14, 4, '#1c140e').r(15, y + 5, 3, 1, '#4a3a5a');
  else b.r(13, y + 1, 14, 5, WOOD[2]).r(14, y, 12, 1, WOOD[2]).r(13, y + 1, 14, 1, WOOD[3]).r(13, y + 6, 14, 1, '#2e2016');
  for (const x of [14, 24]) b.r(x, y + (open ? 7 : 0), 2, open ? 7 : 14, G[1]).r(x, y + (open ? 7 : 0), 1, open ? 7 : 14, G[2]);
  if (!open) b.r(18, y + 4, 4, 5, G[1]).r(18, y + 4, 4, 1, G[2]).r(19, y + 6, 2, 2, '#2e2016');
  moss(b, [[4, 30, 4], [35, 32, 4]], 6);
});
export const drawCache = (c, x, y, open) => put(c, open ? 'chestopen' : 'chest', x * T - 12, y * T - 19);
// The court's floor: a compass of coloured stones, a bird at each point.
art('compass', 80, 44, (b) => {
  const cx = 40, cy = 22, tint = { a: ['#8a8470', '#a39d86'], b: ['#4a7a80', '#639aa0'], c: ['#b0603c', '#cc7c50'], d: ['#c8a850', '#e0c674'], e: ['#6a6656', '#7e7a68'] };
  for (let y = 0; y < 44; y++) for (let x = 0; x < 80; x++) {
    const dx = (x + 0.5 - cx) / 38, dy = (y + 0.5 - cy) / 21, d = Math.hypot(dx, dy), u = Math.max(Math.abs(dx), Math.abs(dy)), v = Math.min(Math.abs(dx), Math.abs(dy)), p = Math.abs(dx + dy) * 0.707, q = Math.abs(dx - dy) * 0.707;
    if (d > 1) continue;
    const k = d > 0.94 ? 'e' : d > 0.82 ? 'b' : d > 0.77 ? 'e' : d < 0.12 ? 'd' : v < (0.76 - u) * 0.34 ? (dx * dy * (Math.abs(dx) > Math.abs(dy) ? 1 : -1) > 0 ? 'c' : 'd') : Math.min(p, q) < (0.56 - Math.max(p, q)) * 0.42 ? 'b' : 'a';
    const n = rng(x * 31 + (y >> 1) * 977)(); if (n < 0.05) continue;   // stones long gone
    b.dot(x, y, (x + (y >> 1)) % 4 === 0 || y % 4 === 3 ? tint.e[0] : tint[k][n > 0.6 ? 1 : 0]);
  }
}, false);
export const drawCompass = (c, X, Y) => put(c, 'compass', X, Y);

// A stone bird on its plinth, looking to a side; turn: seconds left of a turn (it shudders). Each of the four is its own bird.
const BIRDS = { landing: { long: 0, bill: 5, body: [6.4, 5], tail: 5 }, pool: { long: 8, bill: 8, body: [5.6, 4.6], tail: 3, crest: 5, legs: 4 }, strand: { long: 0, bill: 2, body: [7, 5.6], tail: 7, head: 3 }, islet: { long: 1, bill: 3, body: [5.4, 6.6], tail: 9, crest: 4, hook: true } };
const plinth = (b) => {
  b.r(4, 32, 18, 9, S[2]).r(4, 32, 18, 1, S[4]).r(4, 32, 1, 9, S[3]).r(21, 32, 1, 9, S[1]).r(4, 40, 18, 1, S[1]).r(2, 29, 22, 3, S[3]).r(2, 29, 22, 1, S[5]).r(2, 32, 22, 1, S[0]).r(3, 41, 20, 2, S[2]).r(3, 41, 20, 1, S[4]);
  b.r(8, 35, 10, 4, S[1]); for (let x = 8; x < 18; x++) b.dot(x, 36 + Math.round(Math.sin(x * 1.3)), S[4]);   // waves cut in it
  moss(b, [[5, 41, 4], [21, 31, 3.6]], 4);
};
const STONE = S.slice(1);
// The heron from the front and from behind: a small flat head on a neck folded down into its breast, the long bill laid
// along it, plumes hanging from its nape and breast. Nothing stands up from the head, or it reads as ears.
function heron(b, side) {
  const F = [S[0], S[1], S[2], S[4], S[3]], N = S.slice(1, 5), BILL = [S[1], S[2], S[4], S[5], S[5]];
  if (side === 'side') {   // looking east
    b.r(11, 21, 1, 8, S[2]).r(14, 21, 1, 8, S[3]).r(11, 28, 3, 1, S[3]).r(14, 28, 3, 1, S[4]);
    leaf(b, [9, 16], [5, 19], [2, 23], 2, F); b.ball(11, 16.5, 6.4, 4.4, STONE);
    for (let i = 0; i < 3; i++) leaf(b, [15, 14 + i * 1.3], [10, 15 + i * 1.8], [4 + i * 1.6, 20 + i], 1.7, F);
    limb(b, [[15, 15], [17.4, 12], [14.4, 8.5], [15.4, 5]], 1.9, 1.2, N, 2);   // the neck, an S
    for (const [x, y] of [[16, 20], [18, 19]]) leaf(b, [16, 14], [x + 0.6, 16], [x, y], 0.8, F);   // breast plumes
    b.line(13, 5, 9, 9, S[3]).line(13, 4, 10, 6, S[4]);   // its crest, drooping behind
    b.r(14, 2, 4, 1, S[5]).r(13, 3, 6, 1, S[4]).r(13, 4, 6, 1, S[3]).r(14, 5, 5, 1, S[2]).dot(17, 3, S[0]).r(14, 3, 3, 1, S[1]);
    b.r(19, 4, 3, 1, S[5]).r(22, 5, 3, 1, S[4]).r(19, 5, 3, 1, S[3]);   // the bill
    return;
  }
  const back = side === 'north';
  b.r(10, 21, 1, 8, S[3]).r(15, 21, 1, 8, S[2]).r(9, 28, 3, 1, S[4]).r(14, 28, 3, 1, S[3]);
  b.ball(13, 16.5, 5, 5.8, STONE);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) leaf(b, [13 + s * (4 - i), 12 + i], [13 + s * (6 - i * 1.2), 17], [13 + s * (back ? 1 + i : 3.8 - i * 0.6), 23 - i], 1.6, F);   // wings folded, their tips crossed behind
  if (back) {
    leaf(b, [13, 18], [13, 22], [13, 26], 2, F); limb(b, [[13, 13], [13, 6]], 2, 1.2, N, 2); b.ball(13, 4, 2.1, 2.2, STONE);
    for (const s of [-1, 1]) b.line(13, 4, 13 + s * 2, 12, S[1]); b.line(13, 3, 13, 12, S[5]);   // its crest, down over its neck
    return;
  }
  for (const [x, h] of [[10, 5], [13, 8], [16, 5]]) leaf(b, [x * 0.6 + 5.2, 13], [x, 14], [x, 13 + h], 1, [S[1], S[2], S[3], S[5], S[4]]);   // its breast plumes
  limb(b, [[13, 14], [14.6, 11], [13, 6]], 1.9, 1.2, N, 2);   // the neck, bent back on itself
  b.r(11, 1, 4, 1, S[5]).r(10, 2, 6, 2, S[4]).r(10, 4, 6, 2, S[3]).r(14, 2, 2, 4, S[2]).r(11, 6, 4, 1, S[2]).r(10, 3, 2, 1, S[1]).r(14, 3, 2, 1, S[1]).dots([[10, 4], [15, 4]], S[0]);   // a dark stripe and an eye either side
  b.r(12, 4, 2, 3, S[5]).r(12, 7, 1, 7, S[5]).r(13, 7, 1, 5, S[4]).r(11, 7, 1, 6, S[0]).r(14, 7, 1, 5, S[0]).dot(13, 12, S[0]).dot(12, 14, S[0]);   // the bill, laid down along the neck
}
for (const [id, B] of Object.entries(BIRDS)) for (const side of ['side', 'south', 'north']) art(`${id}_${side}`, 26, 44, (b) => {
  plinth(b);
  if (id === 'pool') { heron(b, side); return; }
  const legs = B.legs || 2, [rx, ry] = B.body, head = B.head || 3.6, by = 28 - legs - ry, hy = by - ry - B.long - head * 0.35, F = [S[0], S[1], S[2], S[4], S[3]];
  if (side === 'side') {   // drawn looking east; west is its mirror
    const bx = 12, hx = bx + rx * 0.55 + (B.long ? 1.5 : 1);
    b.r(bx - 1, 27 - legs, 1, legs + 2, S[2]).r(bx + 2, 27 - legs, 1, legs + 2, S[3]).r(bx - 1, 28, 3, 1, S[3]).r(bx + 2, 28, 3, 1, S[4]);
    if (B.crest) for (let i = 0; i < 3; i++) b.line(Math.round(hx - 1), Math.round(hy - 2), Math.round(hx - 3 - B.crest + i), Math.round(hy - 4 + i * 2 - (B.hook ? 1 : 0)), S[3 + (i % 2)]);
    leaf(b, [bx - rx * 0.4, by], [bx - rx, by + 3], [bx - rx - B.tail * 0.6, by + 3 + B.tail * 0.7], 2.2, F);
    b.ball(bx, by, rx, ry, STONE); if (B.long) limb(b, [[bx + rx * 0.6, by - 1], [hx + 1, by - ry * 0.7 - B.long * 0.5], [hx - 0.5, hy + 1]], 2.4, 1.6, S.slice(1, 5), 2);
    b.ball(hx, hy, head, head, STONE); leaf(b, [hx + head - 1.4, hy], [hx + head + B.bill * 0.5, hy - 0.5], [hx + head - 1 + B.bill, hy + (B.hook ? 3 : 1)], B.hook ? 2 : 1.2, [S[1], S[2], S[4], S[5], S[4]], { full: 0.15 });
    b.dot(Math.round(hx + 1), Math.round(hy - 1), S[0]).dot(Math.round(hx + 1), Math.round(hy - 2), S[1]);
    for (let i = 0; i < 3; i++) leaf(b, [bx + rx * 0.45, by - ry * 0.35 + i * 1.4], [bx - 1, by - 1 + i * 2], [bx - rx - 1 + i * 1.6, by + 2 + i * 1.3], 1.9, F);
  } else {
    const cx = 13, back = side === 'north';
    b.r(cx - 3, 27 - legs, 1, legs + 2, S[3]).r(cx + 2, 27 - legs, 1, legs + 2, S[2]).r(cx - 4, 28, 3, 1, S[4]).r(cx + 1, 28, 3, 1, S[3]);
    if (back) leaf(b, [cx, by], [cx, by + 5], [cx, Math.min(33, by + ry + B.tail)], 2.8, F);
    b.ball(cx, by, rx * 0.86, ry + 0.8, STONE); if (B.long) limb(b, [[cx, by - 2], [cx, hy + 1]], 2.2, 1.7, S.slice(1, 5), 2);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) leaf(b, [cx + s * (rx * 0.75 - i), by - ry * 0.7], [cx + s * (rx + 0.6 - i * 1.6), by + 1], [cx + s * (back ? 1.5 + i : rx * 0.62), by + ry + 2 - i], back ? 2.4 : 1.5, F);
    if (B.crest) for (const i of [-1, 0, 1]) b.line(cx + i, Math.round(hy - 2), cx + i * 2, Math.round(hy - 2 - B.crest + Math.abs(i)), S[3 + (i & 1)]);
    b.ball(cx, hy, head, head, STONE);
    if (!back) { b.dots([[cx - 2, Math.round(hy - 1)], [cx + 2, Math.round(hy - 1)]], S[0]); leaf(b, [cx, hy], [cx, hy + 1], [cx, hy + 1 + Math.min(5, B.bill * 0.7)], B.hook ? 2 : 1.3, [S[1], S[2], S[4], S[5], S[5]], { full: 0.2 }); for (const y of [by, by + 2, by + 4]) for (let x = -2; x <= 2; x += 2) b.dot(cx + x + (y % 4 ? 1 : 0), Math.round(y), S[2]); }
  }
});
export function drawStoneBird(c, x, y, id, side, turn = 0) {
  put(c, `${id}_${side === 'east' || side === 'west' ? 'side' : side}`, x * T - 5 + (turn > 0 ? Math.round(Math.sin(turn * 60)) : 0), y * T - 29, undefined, side === 'west');
}

// ---- the great fig ----
// Its feet at the middle of its tile. seats: where the flock sits in it, px from the picture's top left.
export const FIG = { w: 148, h: 100, seats: [[26, 45], [46, 28], [74, 19], [100, 30], [122, 47], [62, 52], [90, 54]] };
art('fig', FIG.w, FIG.h, (b) => {
  const { w } = FIG, cx = w / 2, G = ['#0f3226', '#1a4a33', '#276440', '#3d8648', '#64ab54', '#98cf6c'];
  for (const [x, y, z, q] of [[-52, 52, 93, 2], [-41, 50, 90, -2], [-28, 54, 95, 3], [31, 54, 94, -3], [43, 50, 91, 2], [55, 52, 94, -2]]) limb(b, [[cx + x + q, y], [cx + x - q * 0.6, (y + z) / 2], [cx + x, z]], 1, 1.8, BARK, x + 60);   // roots let down from the boughs
  limb(b, [[cx - 4, 62], [cx - 22, 50], [cx - 46, 42]], 4.5, 2.4, BARK, 3); limb(b, [[cx + 4, 62], [cx + 24, 50], [cx + 48, 42]], 4.5, 2.4, BARK, 4); limb(b, [[cx, 60], [cx - 6, 40]], 6, 4, BARK, 5);
  for (const [a, z, q] of [[-36, 95, -12], [-22, 98, -10], [38, 95, 12], [23, 98, 10], [-9, 98, -6], [10, 98, 6]]) limb(b, [[cx + q * 0.5, 66], [cx + q, 80], [cx + a * 0.62, 90], [cx + a, z]], 5.4, 1.2, BARK, a + 50);   // buttresses, standing out like fins
  limb(b, [[cx, 54], [cx - 1, 74], [cx, 92]], 11, 12, BARK, 9);
  for (const [x, y0, y1] of [[-7, 60, 92], [-3, 66, 96], [3, 58, 94], [8, 64, 90]]) for (let y = y0; y < y1; y++) b.dot(cx + x + Math.round(Math.sin(y * 0.22 + x) * 1.2), y, BARK[0]).dot(cx + x - 1 + Math.round(Math.sin(y * 0.22 + x) * 1.2), y, BARK[3]);
  b.ball(cx + 1, 76, 3.4, 5, ['#160f0a', '#160f0a', '#241810']);   // a hollow somebody lives in
  b.leaves([[cx, 38, 30], [24, 46, 20], [w - 24, 46, 20], [44, 28, 24], [104, 28, 24], [cx, 20, 19]], [G[0], G[1], G[1]], 11);
  b.leaves([[22, 42, 15], [w - 22, 42, 15], [40, 25, 18], [108, 25, 18], [cx - 4, 36, 21], [cx, 15, 14], [58, 48, 11], [94, 48, 11]], G.slice(1), 23);
  b.leaves([[18, 37, 8], [35, 18, 10], [68, 10, 10], [101, 18, 10], [122, 36, 8], [62, 30, 10], [88, 32, 9]], G.slice(2), 31);
  const R = rng(77);
  for (let i = 0; i < 34; i++) { const x = 8 + R() * (w - 16) | 0, y = 6 + R() * 50 | 0; if (b.at(x, y)?.[0] === '#' && b.at(x + 1, y + 1)) b.r(x, y, 2, 2, '#a83a58').dot(x, y, '#f09aa8'); }
  for (const [x, y, n] of [[16, 60, 12], [34, 58, 16], [52, 60, 9], [97, 60, 11], [115, 58, 17], [131, 60, 11]]) for (let i = 0; i < n; i++) { b.dot(x + (i % 6 > 3 ? 1 : 0), y + i, G[1]); if (i % 3 === 0) b.dot(x - 1, y + i, G[3]).dot(x + 2, y + i + 1, G[2]); }
  moss(b, [[cx - 9, 92, 4], [cx + 12, 94, 4], [cx - 26, 96, 3]], 8);
});
export function drawFig(c, x, y, lean = 0) {
  const X = x * T + 8 - FIG.w / 2, Y = y * T + 17 - FIG.h, cut = 62;
  put(c, 'fig', X, Y, [cut, FIG.h - cut]); put(c, 'fig', X + lean, Y, [0, cut]);
  return { X: X + lean, Y };
}

// ---- the falls ----
// The rock they come over, 8 tiles wide with the water's notch in the middle; the water itself moves (drawFalls).
export const FALLS = { w: 128, h: 58, notch: [48, 80] };
art('cliff', FALLS.w, FALLS.h, (b) => {
  const [n0, n1] = FALLS.notch, W = ['#33383a', '#4c5350', '#6b7068', '#8d8f80', '#b0ae98', '#ccc8b0'], foot = (x) => 44 + Math.round(Math.sin(x * 0.21) * 3 + Math.sin(x * 0.53) * 2) - (Math.abs(x - 64) > 46 ? Math.round((Math.abs(x - 64) - 46) * 0.9) : 0);
  facets(b, [0, 0, 127, 52], (x, y) => y < foot(x) && !(x >= n0 && x < n1 && y > 2), W, { seed: 5, size: 9, bias: 0.3 });
  b.r(n0 - 1, 0, 1, 44, W[0]).r(n1, 0, 1, 44, W[0]);
  for (const [cx, cy, rx, ry, s] of [[n0 - 5, 47, 7, 6, 1], [n1 + 5, 48, 7, 5.4, 2], [n0 - 15, 45, 5, 4, 3], [n1 + 17, 46, 6, 4.4, 4]]) facets(b, [cx - 9, cy - 8, cx + 9, cy + 8], lump(cx, cy, rx, ry, s), W, { seed: s + 20, size: 6, bias: 0.8 });
  moss(b, [[8, 3, 8], [26, 5, 9], [42, 3, 7], [90, 4, 9], [108, 3, 9], [122, 5, 7], [44, 30, 4], [84, 24, 4], [30, 40, 5], [98, 42, 5]], 12);
  for (const [x, y, d] of [[44, 12, -1], [84, 10, 1], [40, 26, -1], [88, 30, 1], [18, 14, 1], [110, 16, -1]]) for (const k of [-1, 0, 1]) leaf(b, [x, y], [x + d * 3 + k * 3, y - 3], [x + d * 5 + k * 5, y + 4], 1.8, MOSS.concat('#b4d880'), { split: 4, deep: 0.2 });
});
// t: seconds, for the water.
export function drawFalls(c, X, Y, t) {
  const [n0, n1] = FALLS.notch, x0 = X + n0, w = n1 - n0, h = 50;
  r(c, x0, Y, w, h, '#3f7fae');
  for (let i = 0; i < w; i += 2) {
    const v = rng(i * 53 + 7)(), fast = 46 + v * 40; r(c, x0 + i, Y, 2, h, ['#4b8dbb', '#5c9fca', '#427fae', '#6fb0d6'][Math.floor(v * 4)]);
    for (let k = 0; k < 3; k++) { const y = ((t * fast + v * 97 + k * 19) % (h + 8)) - 8, a = Math.max(0, y), z = Math.min(h, y + 6 + v * 7); if (z > a) r(c, x0 + i, Y + (a | 0), 1, Math.ceil(z - a), k ? '#a8d4ec' : '#e4f4fc'); }
  }
  r(c, x0, Y, w, 3, '#8cc4e2'); r(c, x0, Y, w, 1, '#d6eefa');
  put(c, 'cliff', X, Y);
  for (let i = 0; i < 20; i++) { const v = rng(i * 91 + 3)(), k = (t * (0.7 + v * 0.6) + v * 9) % 1, s = 3 + Math.round((1 - k) * 3); c.globalAlpha = 0.75 * (1 - k); r(c, Math.round(x0 + (i / 19) * w - 3 + (v - 0.5) * 6), Math.round(Y + h - 1 - k * 7 * v), s, s - 1, '#f2fafe'); }   // spray
  c.globalAlpha = 0.6; for (let i = 0; i < 3; i++) { const k = (t * 0.4 + i / 3) % 1; c.globalAlpha = 0.6 * (1 - k); r(c, Math.round(x0 - k * 7), Math.round(Y + h + 1 + k * 9), Math.round(w + k * 14), 1, '#d6eefa'); }
  c.globalAlpha = 1;
}

// ---- the landing ----
art('crag', 60, 34, (b) => {   // the way up the Smoke Peak
  facets(b, [1, 0, 58, 32], (x, y) => y > 1 + Math.abs(x - 30) * 0.42 + Math.sin(x * 0.7) * 1.6 && y < 33, LAVA, { seed: 9, size: 8, bias: 0.4 });
  for (let y = 11; y < 33; y++) { const half = Math.min(8, 3.4 + (y - 11) * 0.7); b.r(Math.round(30 - half), y, Math.round(half * 2), 1, y > 27 ? '#4a1c14' : y > 23 ? '#2a1214' : '#120c10'); }
  for (const [x, y] of [[21, 17], [20, 23], [38, 16], [39, 22], [26, 10], [32, 9]]) b.r(x, y, 3, 3, LAVA[3]).r(x, y, 3, 1, LAVA[4]);
  b.r(24, 29, 12, 3, '#a8381c').r(26, 30, 8, 2, '#e8702a').r(28, 31, 5, 1, '#ffc85a');
  for (const l of [[[12, 14], [15, 20], [12, 27]], [[46, 13], [44, 19], [48, 25]], [[36, 4], [38, 9], [36, 12]]]) for (let i = 0; i < 2; i++) b.line(...l[i], ...l[i + 1], '#d8542a').dot(...l[i + 1], '#ffb04a');
}, true);
art('stall', 56, 62, (b) => {   // the trader's, in thatch and driftwood; the trader stands behind the counter
  for (const x of [6, 48]) limb(b, [[x, 60], [x + 1, 18]], 1.6, 1.4, BARK, x);
  b.r(4, 44, 48, 13, WOOD[1]).r(4, 41, 48, 4, WOOD[2]).r(4, 41, 48, 1, WOOD[3]).r(4, 45, 48, 1, WOOD[0]); for (let x = 4; x < 52; x += 6) b.r(x, 46, 1, 11, WOOD[0]).r(x + 1, 46, 1, 11, WOOD[2]);
  for (let x = 6; x < 50; x++) { const y = 46 + Math.round(Math.sin(((x - 6) / 44) * Math.PI) * 5); b.dot(x, y, '#e0d0a8'); if (x % 7 === 3) b.r(x - 1, y + 1, 3, 3, ['#f0c8b8', '#7ab0c8', '#e8c060'][x % 3]).dot(x, y + 4, '#c08a78'); }   // shells on a string
  for (let i = 0; i < 17; i++) { const half = 15 + i * 0.8; for (let a = -half; a < half; a++) b.dot(Math.round(28 + a), 2 + i, THATCH[(Math.round(a) * 5 + i * 7 & 7) < 2 ? 0 : i % 6 === 5 ? 0 : a < -half * 0.4 ? 3 : a < half * 0.4 ? 2 : 1]); }
  b.r(12, 1, 32, 2, THATCH[1]).r(12, 1, 32, 1, THATCH[3]); for (let x = 0; x < 56; x += 1) b.r(x, 19, 1, 1 + ((x * 7) % 4), THATCH[(x * 3) % 4]);
  b.ball(11, 38, 3.4, 3.4, ['#4e3018', '#7a4e28', '#a87440']).ball(16, 39, 3, 2.8, ['#4e3018', '#7a4e28', '#a87440']);   // husks, fruit, a jar, a rolled map
  b.r(38, 36, 4, 5, '#5a9aa8').r(38, 36, 1, 5, '#a8dce0').r(38, 35, 4, 1, WOOD[0]).ball(45, 38.6, 2.6, 2.4, ['#a84a28', '#e08a34', '#f8c060']).ball(48, 39, 2, 2, ['#a84a28', '#e08a34', '#f8c060']);
  b.r(9, 23, 1, 4, '#c2a46a').ball(9.5, 29, 2.4, 3, ['#8a6420', '#e0a83a', '#ffe28a']);   // a lamp
});
const vine = (b, x, y, n) => { for (let i = 0; i < n; i++) { b.dot(x + (i % 5 > 2 ? 1 : 0), y + i, MOSS[1]); if (i % 3 === 1) b.dot(x - 1, y + i, MOSS[3]).dot(x + 2, y + i, MOSS[2]); } };
art('altar', 26, 30, (b) => {
  blocks(b, 5, 13, 16, 14, S, { seed: 4, course: 7, long: 9 }); b.r(2, 8, 22, 5, S[4]).r(2, 8, 22, 1, S[5]).r(2, 12, 22, 1, S[2]).r(4, 13, 18, 1, S[0]).r(3, 26, 20, 3, S[3]).r(3, 26, 20, 1, S[5]);
  b.ball(13, 8, 6.4, 2.6, [S[1], S[1], S[2]]).r(8, 6, 10, 1, S[5]).ball(13, 19.5, 4, 4, ['#8a6a30', '#c8a850', '#ecd486']); for (let i = 0; i < 8; i++) b.dot(Math.round(13 + Math.cos(i * 0.785) * 5.6), Math.round(19.5 + Math.sin(i * 0.785) * 5.6), '#c8a850');   // a sun, worn gold
  b.dots([[12, 19], [15, 19]], '#6a4c20').r(12, 21, 4, 1, '#6a4c20'); moss(b, [[3, 10, 4], [22, 26, 4]], 4); vine(b, 4, 10, 13); vine(b, 21, 11, 8);
});
art('lantern', 24, 38, (b) => {   // a stone lantern with a bird for a finial
  b.r(5, 33, 14, 4, S[2]).r(5, 33, 14, 1, S[4]).r(8, 23, 8, 10, S[3]).r(8, 23, 2, 10, S[4]).r(14, 23, 2, 10, S[1]).r(5, 21, 14, 3, S[3]).r(5, 21, 14, 1, S[5]).r(5, 23, 14, 1, S[1]);
  b.r(7, 12, 10, 9, S[2]).r(7, 12, 1, 9, S[4]).r(16, 12, 1, 9, S[1]).r(9, 14, 6, 6, '#221c1a').r(11, 14, 1, 6, S[1]);
  for (let i = 0; i < 5; i++) b.r(8 - i * 1.5 | 0, 7 + i, 8 + i * 3, 1, S[i === 4 ? 1 : i === 0 ? 5 : 4 - (i > 2 ? 1 : 0)]); b.dots([[1, 10], [22, 10], [2, 10], [21, 10]], S[4]);
  b.ball(12, 5, 2.4, 2.4, STONE).dot(14, 4, S[4]).dot(15, 4, S[3]).r(8, 5, 3, 1, S[3]); moss(b, [[5, 34, 4], [19, 11, 3.6]], 7);
});
art('lanternlit', 24, 38, (b) => b.r(9, 14, 6, 6, '#e8902a').r(10, 15, 4, 5, '#ffcf5a').r(11, 17, 2, 3, '#fff4c0').r(11, 14, 1, 3, '#8a5a20'), false);
art('basin', 22, 20, (b) => {
  b.r(7, 12, 8, 6, S[2]).r(7, 12, 2, 6, S[4]).r(13, 12, 2, 6, S[1]).r(4, 17, 14, 2, S[3]).r(4, 17, 14, 1, S[4]);
  b.ball(11, 9, 9.6, 5.4, S.slice(1)).ball(11, 7.4, 8.8, 3.6, [S[4], S[4], S[5]]).ball(11, 7.6, 7, 2.5, [S[0], S[1], S[1]]).r(8, 8, 3, 1, S[2]); moss(b, [[3, 9, 3], [17, 17, 3.4]], 6);
});
art('basinfull', 22, 20, (b) => b.ball(11, 7.6, 7, 2.5, ['#3f86ac', '#5aa8cc', '#7cc4de']).r(6, 7, 4, 1, '#d8f0fa'), false);
const STAND = { [TILE.islandTrader]: ['stall', -12, -46, 14], [TILE.peakMouth]: ['crag', -22, -18, 13], [TILE.altar]: ['altar', -5, -14, 13], [TILE.stoneLantern]: ['lantern', -4, -22, 13], [TILE.basin]: ['basin', -3, -4, 14] };
export const STANDS = new Map(Object.entries(STAND));
export function drawStand(c, tile, x, y, on = false) {
  const [name, dx, dy] = STAND[tile]; put(c, name, x * T + dx, y * T + dy);
  if (on) put(c, { lantern: 'lanternlit', basin: 'basinfull' }[name], x * T + dx, y * T + dy);
}

// The three shells, small to large: a spired one, a fan, a great whorl.
const SHELL = ['#a8705c', '#dba088', '#f4cdb8', '#fff0e2'];
art('shell0', 18, 20, (b) => { for (let i = 0; i < 8; i++) b.r(8 - (i >> 1), 10 + i, 2 + i, 1, SHELL[i % 3 === 2 ? 0 : 2]).dot(8 - (i >> 1), 10 + i, SHELL[3]); b.r(9, 17, 3, 1, SHELL[0]); });
art('shell1', 18, 20, (b) => { for (let y = 0; y < 9; y++) { const h = Math.round(6 * Math.sqrt(1 - ((y - 3.5) / 6.2) ** 2)); for (let x = -h; x <= h; x++) b.dot(9 + x, 8 + y, (Math.round((x / (10 - y)) * 6) & 1) ? '#c86a7a' : y < 2 ? '#fbdcd8' : '#eda4a4'); } b.r(7, 17, 5, 1, '#c86a7a').r(8, 16, 3, 1, '#fbdcd8'); });
art('shell2', 18, 20, (b) => { b.ball(9, 11, 7.4, 6.6, SHELL).ball(4.5, 8, 3.4, 3.4, SHELL).dot(2, 5, SHELL[2]).dot(3, 5, SHELL[1]).ball(12, 13, 3.6, 3.4, ['#8a4a58', '#c86a7a', '#f0a4a8']); b.line(7, 5, 6, 15, SHELL[0]).line(11, 5, 9, 9, SHELL[0]).dots([[8, 3], [12, 4], [15, 7]], SHELL[3]); });

// ---- the camp ----
// Four tiles wide: poles up, a canvas half unrolled, Rook's father's things; or the hut with its hammock.
art('plot', 72, 56, (b) => {
  limb(b, [[8, 53], [15, 22]], 1.6, 1.3, BARK, 2); limb(b, [[22, 53], [14, 21]], 1.6, 1.3, BARK, 3); limb(b, [[62, 53], [56, 22]], 1.6, 1.3, BARK, 4); limb(b, [[50, 53], [57, 21]], 1.6, 1.3, BARK, 5); limb(b, [[10, 24], [62, 25]], 1.6, 1.4, BARK, 6);
  for (let x = 16; x < 36; x++) { const n = 14 + Math.round(Math.sin(x * 0.6) * 2 + (x - 16) * 0.35); b.r(x, 25, 1, n, CANVAS[x % 6 < 2 ? 1 : 2]).dot(x, 25, CANVAS[3]).dot(x, 25 + n - 1, CANVAS[0]); }   // canvas hung to dry since who knows when
  b.r(14, 22, 3, 4, '#e0d0a8').r(56, 22, 3, 4, '#e0d0a8');
  b.r(38, 41, 13, 11, WOOD[1]).r(38, 41, 13, 2, WOOD[3]).r(38, 46, 13, 1, WOOD[0]).r(38, 51, 13, 1, WOOD[0]).r(40, 43, 1, 8, WOOD[0]).r(48, 43, 1, 8, WOOD[0]).r(42, 48, 6, 2, '#e8dcc0');
  b.ball(44, 37, 4.4, 3.6, ['#7e2c28', '#b8443a', '#de6a56']).r(43, 32, 3, 2, IRONISH[1]);   // a red kettle
  for (const [x, y] of [[22, 50], [26, 52], [31, 52], [35, 50], [32, 47], [26, 47]]) b.ball(x, y, 2.4, 2, S.slice(1)); b.line(25, 50, 32, 49, '#2a201a').line(26, 48, 31, 51, '#4a3a2e');   // a cold fire
});
art('hut', 72, 56, (b) => {
    b.r(6, 26, 34, 26, WOOD[1]); for (let i = 0; i < 9; i++) b.r(6 + i * 4, 26, 1, 26, WOOD[0]).r(7 + i * 4, 26, 1, 26, WOOD[2]);
    b.r(18, 32, 11, 20, '#1e1610').r(18, 32, 11, 1, WOOD[3]).r(17, 32, 1, 20, WOOD[2]).r(29, 32, 1, 20, WOOD[2]).r(19, 33, 4, 14, '#d86a4a').r(19, 33, 4, 1, '#f0987a').r(8, 34, 7, 6, '#2c4656').r(8, 34, 7, 1, WOOD[3]).r(9, 35, 2, 2, '#ffd98a');
    for (let i = 0; i < 24; i++) { const half = 7 + i * 0.72; for (let a = -half; a < half; a++) b.dot(Math.round(23 + a), 4 + i, THATCH[(Math.round(a) * 7 + i * 3 & 7) < 2 ? 0 : i % 5 === 4 ? 1 : a < -half * 0.3 ? 3 : a < half * 0.5 ? 2 : 1]); }
    b.r(16, 3, 14, 3, THATCH[1]).r(16, 3, 14, 1, THATCH[3]); for (let i = 0; i < 46; i += 2) b.r(i, 28, 1, 1 + (i % 3), THATCH[i % 4]);
    b.r(64, 18, 4, 34, WOOD[1]).r(64, 18, 1, 34, WOOD[3]).r(63, 18, 6, 2, WOOD[2]);   // the post
    for (let i = 0; i <= 24; i++) { const sag = Math.round(Math.sin((i / 24) * Math.PI) * 9); b.r(40 + i, 32 + sag, 1, 5, ['#e8dcc0', '#c0443a', '#e8dcc0', '#3a7a8a'][(i >> 1) % 4]).dot(40 + i, 37 + sag, '#8a5a4a'); }
    b.r(43, 48, 7, 4, WOOD[2]).r(43, 48, 7, 1, WOOD[3]).ball(46, 46, 2.4, 2.4, ['#4e3018', '#7a4e28', '#a87440']);   // a crate, a milk husk with a straw
});
export const drawCamp = (c, x, y, built) => put(c, built ? 'hut' : 'plot', x * T - 4, (y + 2) * T - 55);

// ---- the dig, and old stones in the jungle (data/isle.js DECOR) ----
const BONE = ['#9c8a68', '#c4b48e', '#e2d6b6', '#f8f2de'], SANDS = ['#7a5c36', '#9c7a4a', '#bd9a62', '#d8b87e', '#ecd49e'];
const column = (b, cx, y0, y1, broken) => { b.r(cx - 5, y0, 11, y1 - y0, S[3]); for (let i = -5; i < 6; i++) b.r(cx + i, y0 + (broken ? Math.round(Math.abs(Math.sin(i * 1.3 + broken)) * 4) : 0), 1, y1 - y0 - 4, i % 3 === 0 ? S[i < 0 ? 2 : 1] : S[i < -2 ? 5 : i < 2 ? 4 : i < 4 ? 3 : 2]); if (broken) for (let i = -5; i < 6; i++) for (let y = y0; y < y0 + Math.round(Math.abs(Math.sin(i * 1.3 + broken)) * 4); y++) b.dot(cx + i, y, null); };
// A cut in the sand, squared off with string, a ladder down into it; find(): what is coming up in it.
function trench(b, find) {
  b.r(5, 6, 46, 26, SANDS[1]).r(5, 6, 46, 7, SANDS[0]).r(5, 6, 46, 1, '#5a4226').r(5, 9, 46, 1, SANDS[1]).r(5, 6, 3, 26, SANDS[0]).r(8, 13, 43, 19, SANDS[1]).r(5, 31, 46, 1, SANDS[4]).r(50, 6, 1, 26, SANDS[3]);
  for (let y = 15; y < 30; y++) for (let x = 9; x < 49; x++) if (rng(x * 17 + y * 131)() > 0.93) b.dot(x, y, SANDS[2]);
  find();
  for (const x of [4, 27, 51]) for (const y of [2, 28]) b.r(x, y, 2, 6, WOOD[2]).r(x, y, 1, 6, WOOD[3]); b.r(5, 3, 47, 1, '#f4ecd8').r(5, 30, 47, 1, '#f4ecd8').r(28, 3, 1, 27, 'rgba(244,236,216,.55)');
  limb(b, [[43, 9], [45, 27]], 0.9, 0.9, BARK, 2); limb(b, [[48, 9], [50, 27]], 0.9, 0.9, BARK, 3); for (let i = 0; i < 4; i++) b.r(44 + (i >> 1), 12 + i * 4, 5, 1, WOOD[3]);
}
// name: [picture's height, drawing], as wide as data/isle.js DECOR_WIDE says; its foot is on the tile's bottom.
export const DECOR_ART = {
  pillar: [44, (b) => { column(b, 12, 8, 40); b.r(4, 3, 16, 5, S[4]).r(4, 3, 16, 1, S[5]).r(4, 7, 16, 1, S[1]).r(4, 38, 16, 4, S[3]).r(4, 38, 16, 1, S[5]); moss(b, [[5, 5, 4], [18, 40, 4], [9, 36, 3]], 5); vine(b, 16, 7, 20); }],
  stub: [30, (b) => { column(b, 12, 6, 26, 2); b.r(4, 24, 16, 4, S[3]).r(4, 24, 16, 1, S[5]); moss(b, [[6, 26, 4], [14, 12, 3]], 7); }],
  fallen: [22, (b) => { for (let x = 6; x < 32; x++) for (let y = 7; y < 18; y++) b.dot(x, y, (y - 7) % 3 === 0 ? S[y < 12 ? 3 : 1] : S[y < 9 ? 5 : y < 12 ? 4 : y < 15 ? 3 : 2]); b.ball(32, 12.4, 3.4, 5.8, [S[2], S[3], S[4]]).ball(32, 12.4, 1.6, 3, [S[1], S[2]]); for (const [y, n] of [[7, 3], [10, 1], [13, 4], [16, 2]]) b.r(6, y, n, 2, null); moss(b, [[12, 8, 4.4], [24, 16, 4]], 9); }],
  blocks: [22, (b) => { blocks(b, 5, 9, 15, 10, S, { seed: 3, course: 10, long: 15 }); blocks(b, 21, 11, 13, 8, S, { seed: 6, course: 8, long: 13 }); blocks(b, 12, 2, 13, 8, S, { seed: 9, course: 8, long: 13 }); b.r(9, 13, 6, 3, S[1]).r(10, 14, 4, 1, S[4]); moss(b, [[7, 18, 4], [24, 4, 4], [32, 17, 3]], 6); }],
  urns: [24, (b) => { for (const [x, y, k] of [[8, 14, 1], [16, 16, 0.8]]) { b.ball(x, y, 5 * k, 6 * k, ['#6e3420', '#a05030', '#c8744a', '#e29a68']).r(Math.round(x - 2), Math.round(y - 7 * k), 5, 2, '#c8744a').r(Math.round(x - 2), Math.round(y - 7 * k), 5, 1, '#f0b484').r(Math.round(x - 4 * k), Math.round(y - 1), Math.round(8 * k), 1, '#f0dcb0'); for (let i = -3; i <= 3; i += 2) b.dot(Math.round(x + i * k), Math.round(y + 1), '#2e4a5a'); } b.r(5, 20, 4, 2, '#a05030').dot(5, 20, '#e29a68'); }],
  sandstone: [24, (b) => { facets(b, [3, 2, 20, 21], lump(12, 13, 8.6, 8.4, 5, 0.2), SANDS, { seed: 11, size: 6, bias: 0.4 }); }],
  outcrop: [38, (b) => { facets(b, [2, 1, 38, 35], (x, y) => lump(13, 21, 10, 17, 3, 0.2)(x, y) || lump(28, 26, 10, 10, 8, 0.2)(x, y), SANDS, { seed: 14, size: 8, bias: 0.3 }); for (const y of [13, 21, 28]) for (let x = 3; x < 38; x++) { const z = y + Math.round(Math.sin(x * 0.4) * 1.2); if (b.at(x, z)) b.dot(x, z, SANDS[1]); } }],
  spoil: [26, (b) => { facets(b, [3, 6, 37, 23], (x, y) => y < 24 && y > 8 + Math.abs(x - 19) ** 1.35 * 0.27, SANDS, { seed: 4, size: 6, bias: 0.5 }); limb(b, [[24, 14], [28, 1]], 1, 0.9, BARK, 2); b.r(26, 0, 5, 2, WOOD[2]).r(22, 13, 5, 5, IRONISH[1]).r(22, 13, 5, 1, IRONISH[2]); b.dots([[10, 19], [15, 14], [31, 21]], '#f4eedc').r(12, 21, 3, 2, S[3]); }],
  trench: [36, (b) => trench(b, () => { for (let y = 16; y < 29; y++) for (let x = 14; x < 40; x++) { const d = Math.hypot((x - 27) / 13, (y - 22) / 7), n = rng(x * 17 + y * 131)(); if (d < 1 && n > 0.12) b.dot(x, y, d > 0.8 ? '#4a7a80' : d > 0.62 ? '#e0d4b0' : d > 0.4 ? '#b0603c' : d > 0.22 ? '#e0c674' : '#4a7a80'); } })],   // a mosaic floor
  trenchpots: [36, (b) => trench(b, () => {   // the foot of a wall, jars still standing along it
    blocks(b, 9, 13, 34, 6, S, { seed: 12, course: 3, long: 8 });
    for (const [x, y, k] of [[14, 22, 1], [23, 23, 0.8], [35, 22, 1]]) b.ball(x, y, 3.8 * k, 4.4 * k, ['#6e3420', '#a05030', '#c8744a', '#e29a68']).r(x - 1, Math.round(y - 5 * k), 3, 2, '#c8744a').r(x - 2, y - 1, 5, 1, '#f0dcb0');
    b.r(27, 27, 4, 2, '#a05030').dot(27, 27, '#e29a68').r(17, 28, 3, 1, '#c8744a').r(30, 22, 1, 4, WOOD[2]).r(29, 26, 3, 2, '#c8a870');   // sherds, a brush
  })],
  trenchbone: [36, (b) => trench(b, () => {   // a sea-beast's spine and ribs, half brushed clean
    b.ball(25, 22, 16, 7.4, [SANDS[0], SANDS[0], '#8a6a40']);
    for (let i = 0; i < 7; i++) { const x = 12 + i * 4, y = 21 - Math.round(Math.sin(i * 0.5) * 2); for (const s of [-1, 1]) b.line(x + 1, y, x + 3, y + s * (6 - Math.abs(i - 2)), BONE[2]).line(x + 2, y, x + 4, y + s * (6 - Math.abs(i - 2)), BONE[1]); b.r(x, y - 1, 3, 3, BONE[2]).r(x, y - 1, 3, 1, BONE[3]).dot(x + 2, y + 1, BONE[0]); }
    b.ball(39, 20, 3, 3.4, BONE).dot(40, 19, SANDS[0]);
  })],
};
// The same ruins out at the dig: sun-bleached, sand in place of moss.
const DRY = new Map([...S.map((c, i) => [c, ['#5a4a36', '#7e6a4c', '#a08a64', '#c2aa7e', '#dcc79a', '#f0e2bc'][i]]), ...MOSS.map((c, i) => [c, SANDS[Math.min(4, i + 1)]])]);
for (const k of ['pillar', 'stub', 'fallen', 'blocks']) DECOR_ART[`dry${k}`] = [DECOR_ART[k][0], (b) => { DECOR_ART[k][1](b); b.px = b.px.map((c) => DRY.get(c) || c); }];
for (const [name, [h, draw]] of Object.entries(DECOR_ART)) art(name, DECOR_WIDE[name] * T + 8, h, draw, !name.startsWith('trench'));
export const drawDecor = (c, name, x, y) => put(c, name, x * T - 4, (y + 1) * T - DECOR_ART[name][0] + 2);

// ---- its sights (render/curios.js shows them): [picture's height, drawing], as wide as their tiles and 8 px ----
const PAPER = '#f4ecd8', INK = '#5a5048';
const FERN = ['#1d5232', '#2f7a3c', '#5aa348', '#8cc860', '#c0e088'];
export const ISLE_CURIOS = {
  stonehead: [2, 48, (b) => {   // a long old face, sunk to the chin, a tree's roots down over its brow
    facets(b, [4, 5, 36, 46], (x, y) => { const k = (y - 24) / 21, half = 14.5 - Math.max(0, k) ** 2 * 3.5 - Math.max(0, -k) ** 3 * 5; return Math.abs(x - 20) < half && y > 5; }, S, { seed: 21, size: 9, bias: 0.4 });
    b.r(3, 20, 3, 13, S[3]).r(3, 20, 1, 13, S[4]).r(34, 20, 3, 13, S[1]).r(4, 24, 1, 6, S[1]).r(35, 24, 1, 6, S[0]);   // ears
    b.r(7, 17, 26, 4, S[3]).r(7, 17, 26, 1, S[5]).r(7, 20, 26, 1, S[1]); for (const x of [9, 24]) b.r(x, 21, 8, 4, S[0]).r(x + 1, 24, 6, 2, S[2]).r(x + 1, 24, 6, 1, S[4]).r(x + 2, 22, 2, 1, S[1]);
    for (let y = 18; y < 34; y++) { const w = 4 + (y > 28 ? 3 : y > 24 ? 1 : 0); b.r(20 - (w >> 1), y, w, 1, S[3]).dot(20 - (w >> 1), y, S[5]).dot(20 - (w >> 1) + w - 1, y, S[1]); } b.r(17, 33, 7, 1, S[0]).dots([[18, 32], [22, 32]], S[0]);
    b.r(13, 37, 14, 2, S[3]).r(13, 37, 14, 1, S[4]).r(12, 39, 16, 1, S[0]).r(14, 40, 12, 2, S[4]).r(14, 42, 12, 1, S[1]).dots([[11, 38], [28, 38]], S[0]);
    limb(b, [[14, 5], [9, 12], [7, 24], [2, 45]], 2, 1.2, BARK, 2); limb(b, [[27, 5], [33, 13], [33, 30], [38, 45]], 2, 1.2, BARK, 3); limb(b, [[21, 5], [24, 11], [23, 16]], 1.4, 0.8, BARK, 4);
    b.leaves([[11, 6, 6.4], [29, 6, 6.4], [20, 5, 5.6]], FERN.slice(0, 4), 41); vine(b, 14, 10, 9); vine(b, 29, 11, 13); moss(b, [[12, 44, 5], [28, 34, 3]], 9);
    leaf(b, [6, 46], [2, 38], [1, 42], 1.8, FERN, { split: 4, deep: 0.2 }); leaf(b, [6, 46], [11, 37], [14, 42], 1.8, FERN, { split: 4, deep: 0.2 }); leaf(b, [34, 46], [30, 38], [27, 43], 1.8, FERN, { split: 4, deep: 0.2 });
  }],
  totem: [1, 66, (b) => {   // three great birds, one on the other's head, wings out at the top
    const P = [['#1e5a50', '#2e7a6a', '#5ab09a'], ['#7e2c28', '#b8443a', '#e0705a'], ['#24507a', '#3a72a4', '#78aed4']];
    limb(b, [[12, 62], [12, 6]], 5.6, 5, BARK, 6);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) leaf(b, [12 + s * 4, 14 + i * 2], [12 + s * 8, 10 + i * 3], [12 + s * (11 - i), 8 + i * 5], 1.6, [P[0][0], P[0][1], P[0][2], '#e8c060', P[0][0]]);
    P.forEach(([d, m, l], i) => {
      const y = 4 + i * 18;
      b.r(6, y, 12, 9, m).r(6, y, 12, 2, l).r(6, y, 2, 9, l).r(16, y, 2, 9, d).r(6, y + 9, 12, 1, d);   // a head
      for (const x of [7, 13]) b.r(x, y + 2, 4, 4, PAPER).r(x + 1, y + 3, 2, 2, '#221c1a').dot(x + 1, y + 3, '#ffffff');
      b.r(10, y + 5, 4, 3, '#e8c060').r(10, y + 5, 4, 1, '#ffe28a').r(11, y + 8, 2, 2, '#b88a34');   // its bill
      for (let j = 0; j < 7; j++) for (let x = 7; x < 17; x++) b.dot(x, y + 10 + j, (x + (j >> 1) * 2) % 4 === 0 ? d : j % 2 ? BARK[2] : BARK[3]);   // cut feathers
      b.r(5, y + 11, 2, 6, m).r(5, y + 11, 1, 6, l).r(17, y + 11, 2, 6, d);
    });
    b.ball(6, 61, 4, 3, S.slice(1)).ball(18, 61, 4, 3, S.slice(1)).ball(12, 62, 5, 3, S.slice(1)); moss(b, [[5, 60, 3], [19, 62, 3]], 4);
  }],
  orchids: [2, 34, (b) => {   // a fallen trunk, broken at one end, in flower from end to end
    for (let x = 2; x < 36; x++) { const top = 16 + Math.round(Math.sin(x * 0.3)), n = 13 - (x < 5 ? 5 - x : 0); for (let j = 0; j < n; j++) b.dot(x, top + j, BARK[j < 2 ? 3 : j < 5 ? 2 : j < 10 ? ((x + j * 3) % 7 < 2 ? 0 : 1) : 0]); }
    b.ball(34, 23, 4, 6.6, ['#7a5e3c', '#a5824e', '#cfae74']).ball(34, 23, 2.4, 4.2, ['#5a4026', '#5a4026', '#7a5e3c']).ball(34, 23, 1, 2, ['#22160e', '#2a1c12']); limb(b, [[10, 17], [6, 9]], 1.6, 0.9, BARK, 5);
    moss(b, [[8, 17, 6], [19, 16, 7], [28, 17, 5]], 51);
    for (const [x, y, a, z] of [[12, 17, 6, 15], [12, 17, 19, 12], [25, 17, 20, 13], [25, 17, 32, 13]]) leaf(b, [x, y], [(x + a) / 2, y - 6], [a, z], 1.6, FERN);
    [[9, 17, 4, 6, 0], [13, 16, 13, 3, 1], [18, 16, 21, 7, 2], [23, 17, 27, 3, 0], [28, 17, 34, 8, 1], [6, 20, 3, 14, 2]].forEach(([x, y, a, z, c]) => {   // sprays, three or four flowers on each
      b.line(x, y, a, z + 2, '#3f7a34');
      const [d, m, l] = [['#7a4ac0', '#b48ae8', '#e8d8ff'], ['#b83a84', '#ee86c0', '#ffd8ee'], ['#e0a83a', '#f8dc7a', '#fff8d0']][c];
      for (let i = 0; i < 3; i++) { const u = Math.round(a + (x - a) * i * 0.27 + (i % 2)), v = Math.round(z + (y - z) * i * 0.27); b.r(u - 1, v, 4, 2, m).r(u, v - 1, 2, 4, m).dots([[u - 1, v + 1], [u + 2, v + 1], [u, v + 2]], d).r(u, v - 1, 2, 1, l).dot(u, v, l).dot(u + 1, v + 1, d); }
    });
    leaf(b, [5, 31], [1, 24], [1, 28], 1.7, FERN, { split: 4, deep: 0.2 }); leaf(b, [29, 32], [24, 25], [21, 30], 1.7, FERN, { split: 4, deep: 0.2 });
  }],
  turtle: [2, 26, (b) => {
    const K = ['#3f5a30', '#5c8040', '#86a858', '#b0c87a'], H = ['#46361e', '#6a5230', '#8e7244', '#b49660', '#d4bc84'];
    b.ball(7, 17, 5, 4, K).r(3, 18, 4, 1, K[0]).dot(6, 16, '#221c14').dot(5, 15, K[0]).dots([[8, 14], [10, 16]], K[3]); b.ball(13, 22, 6, 2.6, K).ball(32, 22, 5, 2.4, K).line(36, 21, 38, 23, K[1]);
    b.ball(23, 14, 13, 9, H); for (const [x, y] of [[23, 9], [16, 12], [30, 12], [23, 16], [14, 18], [32, 18]]) { b.r(x - 3, y - 2, 6, 4, H[3]).r(x - 2, y - 3, 4, 6, H[3]).r(x - 2, y - 2, 4, 1, H[4]).r(x - 2, y - 1, 1, 2, H[4]); }
    b.r(11, 19, 24, 2, H[1]).r(11, 19, 24, 1, H[3]); b.r(27, 3, 4, 3, '#d8603a').r(27, 3, 4, 1, '#f59a6a').dots([[26, 2], [31, 2], [25, 1], [32, 1], [26, 6], [31, 6]], '#d8603a').dots([[28, 2], [30, 2]], '#2a1a14');   // the crab
    moss(b, [[17, 7, 3]], 3); for (const [x, w] of [[1, 9], [14, 12], [28, 10]]) b.r(x, 24, w, 1, SANDS[4]);
  }],
  logtin: [1, 16, (b) => {   // a small tea tin, its lid beside it, a page curling out
    b.r(8, 8, 8, 6, '#3f5a6a').r(8, 8, 2, 6, '#7a9aa8').r(14, 8, 2, 6, '#2a3f4c').r(8, 10, 8, 2, '#c8983a').r(8, 10, 3, 1, '#f0cc6a').ball(12, 8, 4, 1.6, ['#1c262e', '#1c262e', '#2a3f4c']);
    b.r(10, 2, 4, 6, PAPER).r(10, 2, 4, 1, '#ffffff').r(13, 3, 1, 5, '#cfc2a0').r(11, 4, 2, 1, INK).r(11, 6, 2, 1, INK).ball(18.5, 13, 3, 1.4, ['#2a3f4c', '#5a7a8a', '#9ab8c4']);
  }],
  oldbones: [5, 50, (b) => {   // something long, on its belly in the sand, laid bare from the snout to the last of its tail
    for (const [cx, rx] of [[18, 16], [44, 24], [72, 14]]) b.ball(cx, 45, rx, 3.4, [SANDS[1], SANDS[2], SANDS[3], SANDS[4]]);
    const spine = (x) => 17 - Math.sin(((x - 24) / 60) * 3.1) * 8 + Math.max(0, x - 56) * 0.86;
    for (let i = 0; i < 8; i++) { const x = 31 + i * 5, y = spine(x), h = 25 - Math.abs(i - 2.6) * 2.4; for (const far of [1, 0]) for (let j = 0; j < h; j++) { const k = j / h, d = Math.sin(k * 2.5) * (far ? 3 : 6) * (far ? 1 : -1) + (far ? 3 : 0), X = Math.round(x + d), Y = Math.round(y + 2 + j * (far ? 0.86 : 1.02)); if (Y > 45) break; b.dot(X, Y, far ? BONE[0] : BONE[k < 0.5 ? 3 : 2]).dot(X + 1, Y, far ? BONE[0] : BONE[1]); } }
    for (let x = 24; x < 84; x += 4) { const y = Math.round(spine(x)), big = x < 60 ? 1 : 0; b.r(x, y, 4, 3 + big, BONE[1]).r(x, y, 3, 2 + big, BONE[2]).r(x, y, 3, 1, BONE[3]).dot(x + 3, y + 1, BONE[0]); if (x < 66) b.r(x + 1, y - 3 - big, 2, 3 + big, BONE[2]).dot(x + 1, y - 3 - big, BONE[3]); }
    limb(b, [[64, 24], [60, 33], [67, 38], [64, 44]], 1.8, 1.2, BONE, 3); limb(b, [[33, 26], [27, 35], [31, 44]], 1.6, 1.1, BONE, 4); for (const [x, y] of [[62, 44], [65, 45], [30, 44], [27, 45]]) b.r(x, y, 4, 1, BONE[3]);
    b.ball(17, 21, 8.6, 7, BONE); limb(b, [[14, 23], [4, 27]], 5, 2.6, BONE, 5); b.ball(4, 26, 2.8, 3, BONE).dot(3, 25, '#5a4630').dot(4, 25, '#5a4630');   // a long skull
    b.ball(17, 20, 3, 2.8, ['#4a3826', '#33261a']).dot(15, 18, BONE[3]).ball(22, 23, 1.6, 2.4, ['#5a4630', '#4a3826']).line(20, 15, 25, 12, BONE[2]).line(20, 16, 25, 13, BONE[1]);   // the eye, a horn at the back
    for (let x = 3; x < 17; x += 2) b.r(x, 29 - (x > 11 ? 1 : 0), 1, 3, '#fffdf4'); limb(b, [[20, 29], [14, 35], [3, 35]], 1.6, 1.4, BONE, 6); for (let x = 4; x < 14; x += 3) b.r(x, 32, 1, 2, '#fffdf4');
    for (const [x, w] of [[2, 14], [22, 11], [38, 16], [58, 12]]) b.r(x, 46, w, 1, SANDS[4]);
    b.r(76, 32, 9, 7, PAPER).r(76, 32, 9, 1, '#ffffff').r(76, 38, 9, 1, '#cfc2a0').r(78, 34, 5, 1, INK).r(78, 36, 4, 1, INK).r(80, 39, 1, 7, WOOD[1]);   // its label, neatly lettered
  }],
  digtent: [3, 44, (b) => {
    for (const x of [6, 48]) limb(b, [[x, 42], [x, 14]], 1.2, 1.1, BARK, x);
    for (let i = 0; i < 14; i++) { const x0 = 9 - Math.round(i * 0.55), w = 38 + Math.round(i * 1.1), sag = 0; for (let x = x0; x < x0 + w; x++) b.dot(x, 2 + i + sag, CANVAS[((x - x0) / w) * 8 % 2 < 1 ? (i < 2 ? 3 : i > 11 ? 1 : 2) : i < 2 ? 2 : i > 11 ? 0 : 1]); }
    for (let x = 1; x < 55; x++) { const h = 3 + Math.round(Math.abs(Math.sin((x / 54) * Math.PI * 6)) * 3); b.r(x, 16, 1, h, Math.floor(x / 4.5) % 2 ? '#b8443a' : CANVAS[3]).dot(x, 16, CANVAS[0]); }
    b.r(12, 29, 32, 3, WOOD[2]).r(12, 29, 32, 1, WOOD[3]).r(12, 32, 32, 1, WOOD[0]).line(16, 33, 13, 42, WOOD[1]).line(17, 33, 20, 42, WOOD[0]).line(39, 33, 42, 42, WOOD[1]).line(38, 33, 35, 42, WOOD[0]);
    b.ball(22, 26, 3.6, 3, ['#2a4a5a', '#3f6a80', '#7aa8b8', '#c0dce4']).r(26, 24, 3, 1, '#3f6a80').dot(28, 23, '#3f6a80').r(21, 22, 2, 1, '#7aa8b8').r(30, 27, 3, 2, PAPER).dot(33, 27, PAPER).r(35, 27, 3, 2, PAPER).r(14, 27, 5, 2, '#8a5a30').r(14, 27, 5, 1, PAPER);
    b.ball(28, 39, 4, 3, ['#6e3420', '#a05030', '#c8744a', '#e29a68']).r(26, 35, 4, 2, '#c8744a').r(25, 38, 7, 1, '#f0dcb0');   // the day's find, under the table
  }],
};
for (const [name, [w, h, draw]] of Object.entries(ISLE_CURIOS)) art(name, w * T + 8, h, draw);
export const drawPicture = put;
