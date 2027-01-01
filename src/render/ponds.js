// 227: the ponds of the open country (a map's `ponds`, a look below), drawn whole over a map's background: any outline of
// water tiles, its steps smoothed into round banks, pale at the rim and deep in the middle, with stones, rushes and lily
// pads. A pond is water that does not run off the map, so the island's sea keeps its own edge (render/shore.js). 335: a
// look with `flow` is running water, which may: a river, its banks wandering, rocks standing in it. What is
// water to the rules is still the tiles; systems/water.js keeps its ripples inside the round shape.
import { T } from '../core/constants.js';
import { drain } from '../core/slices.js';
import { MAPS, landKey } from '../data/maps.js';
import { WATERFALLS } from '../data/falls.js';
import { ICE } from '../data/fish.js';
import { PIER } from '../data/beach.js';
import { FOOTBRIDGE } from '../data/scenery.js';
import { rng } from '../core/random.js';
import { Brush } from './brush.js';
import { distances, smooth } from './shore.js';
import { poolDepth } from './banks.js';
import { TUSSOCK } from '../data/briarwild.js';
import { TILE } from '../data/tiles.js';

const LOOKS = {
  meadow: { stones: 0.1, tufts: 0.4, pads: 0.12 },
  tarn: { stones: 0.4, tufts: 0.12, pads: 0 },
  wooded: { stones: 0.16, tufts: 0.45, pads: 0.22 },
  mere: { stones: 0.16, tufts: 0.3, pads: 0.08 },   // 228
  park: { stones: 0.5, tufts: 0.12, pads: 0.16 },
  green: { stones: 0.2, tufts: 0.25, pads: 0.1 },
  // 335: running water. flow: which way [x, y] it carries what floats on it (systems/water.js); rocks: how many of its tiles
  // may have one; cold: its water in winter, when only its edges freeze.
  river: { stones: 0.26, tufts: 0.4, pads: 0, flow: [1, 0], rocks: 0.3, cold: ['#e2eef4', '#a9cbdd', '#76a5c3', '#5c8fb2', '#4e81a6'] },
  // 336: the farm's (data/layouts.js `water`): a still pond, and a stream, which runs to its mouths (streamOf below).
  farm: { stones: 0.16, tufts: 0.35, pads: 0.1, cold: ['#e2eef4', '#a9cbdd', '#76a5c3', '#5c8fb2', '#4e81a6'] },
  stream: { stones: 0.26, tufts: 0.4, pads: 0, stream: true, rocks: 0.14, cold: ['#e2eef4', '#a9cbdd', '#76a5c3', '#5c8fb2', '#4e81a6'] },
  // 314: black water, in its own tones all year (ripple: what moves on it): the Fen's peat, and the pools Mournfield's graves sank in
  fen: { stones: 0.04, tufts: 0.6, pads: 0.14, ripple: '#5f8478', tones: { bank: ['#4d4a30', '#2b2c1e'], water: ['#3d5a4e', '#29443d', '#1d3431', '#162928', '#112120'], stone: ['#39443c', '#566254', '#75806a', '#98a284'], blades: ['#3a5a2c', '#5c7a38', '#86a04c'] } },
  grave: { stones: 0.4, tufts: 0.4, pads: 0, ripple: '#6f8890', tones: { bank: ['#55513f', '#302f2a'], water: ['#50656a', '#384e55', '#2a3f47', '#20333b', '#1a2a32'], stone: ['#3e4248', '#5e6468', '#82888a', '#aeb2ae'], blades: ['#5c5c34', '#82804a', '#aca468'] } },
};
// 351: the Dunes' two pools, in damp sand with green rushes round them.
LOOKS.oasis = { stones: 0.12, tufts: 0.75, pads: 0, tones: { bank: ['#cdb17a', '#a98a58'], water: ['#a5e0cf', '#62c0bd', '#3a9cae', '#2b7f9c', '#246c8c'], stone: ['#8a7252', '#b0966a', '#cdb68a', '#e6d4aa'], blades: ['#3f7a3a', '#5fa04a', '#8cc460'] } };
const BLUE = { bank: ['#7b6040', '#54402c'], water: ['#93cfdd', '#64acd0', '#4b92c2', '#3f7fb0', '#38719f'], stone: ['#4c5258', '#6c747a', '#929a9c', '#bcc2be'], blades: ['#2f6a38', '#47883f', '#74aa50'] };
const COLD = { bank: ['#eef4f7', '#8fa3b0'], water: ['#cfe3ec', '#b0cfdf', '#98bdd2', '#88b1c9', '#7fa9c4'], stone: ['#5a6670', '#7c8a94', '#a6b4bc', '#eef4f7'], blades: ['#8a7a52', '#a8966a', '#c8b88a'] };
// 350: a pond the game says is frozen (data/fish.js ICE): white at the bank, greyer where it is thick over deep water.
const FROZEN = { ...COLD, water: ['#e6eff3', '#d5e4ec', '#c6dae6', '#bad1e0', '#b1cadb'] }, SNOWED = ['#f3f8fa', '#cddfe8'], CRACK = ['#f7fbfd', '#8fb0c5'];
export const freezes = (mapId, season) => season === 'Winter' && mapId in ICE;
const DRY = ['#6a6a34', '#8c8440', '#b8a656'];   // autumn's rushes
const STEPS = [2.5, 6, 12, 20];   // px from the bank where each tone of water gives way to the next
const PAD = T, ROUND = 8;         // px kept round a pond; how far its corners are smoothed (three passes of this)

// 228: a dock and a footbridge stand in a pond, which runs on under them. 314: so does a tussock, there or sunk.
const OVER = new Set([PIER, FOOTBRIDGE, TUSSOCK]);
export const wetTile = (t) => t === TILE.water || OVER.has(t);
// The ponds of a grid, each a list of its tiles (those under a dock or a bridge too): water that never reaches the map's edge.
export function pondsIn(grid, running = false, fords = new Set()) {
  const seen = new Set(), out = [];
  grid.forEach((row, y) => [...row].forEach((t, x) => {
    if (t !== TILE.water || seen.has(`${x},${y}`)) return;
    const list = [[x, y]]; let edge = false; seen.add(`${x},${y}`);
    for (const [a, b] of list) {
      if (!a || !b || a === row.length - 1 || b === grid.length - 1) edge = true;
      for (const [i, j] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if ((wetTile(grid[j]?.[i]) || fords.has(`${i},${j}`)) && !seen.has(`${i},${j}`)) { seen.add(`${i},${j}`); list.push([i, j]); }
    }
    if (!edge || running) out.push(list);
  }));
  return out;
}

export const pondRipple = (mapId) => LOOKS[MAPS[mapId]?.ponds]?.ripple;   // 314: what drifts on black water, or undefined

// 335: how far a river's bank strays into it at a spot of the map, its two sides each their own way: long bends, short
// ones, a nibble. Never 3 px out over the ground you walk on, nor in as far as a line is cast (tests/pond-banks.test.mjs).
const wander = (x, y) => Math.sin(x * 0.041 + y * 0.08 + 4.8) * 0.1 + Math.sin(x * 0.093 - y * 0.07 + 1.7) * 0.05 + Math.sin(x * 0.27 + y * 0.19) * 0.025;
// 336: a farm's stream, some of it one tile wide: how far in from its tiles' edge its bank lies, as a level of its smoothed
// tiles. (nx, ny): which way the water is, so its two banks bend together and it never closes; at a corner it keeps
// farther in, which rounds the outer one and leaves you the ground in the inner.
const narrow = (x, y, nx, ny) => { const n = Math.hypot(nx, ny) || 1, side = (nx + ny) / n * 1.57; return 1 / (1 + Math.exp(-0.31 * (0.9 + 3.4 * Math.abs(nx * ny) / n / n + Math.sin(x * 0.07 + y * 0.075 + 1 + side) * 2.1 + Math.sin(x * 0.19 - y * 0.17 + side) * 0.7))); };
// One pond's round shape: { x, y, w, h (px on the map), depth (px in from the bank; 0 on land) }. Water a waterfall pours
// through keeps its straight sides.
export function pondShape(tiles, falls = [], run = null, stream = false) {   // run: { w, h }, the map's size in tiles, for running water: it goes on past the map's edge
  const xs = tiles.map((t) => t[0]), ys = tiles.map((t) => t[1]), X = Math.min(...xs) * T - PAD, Y = Math.min(...ys) * T - PAD;
  const w = (Math.max(...xs) + 1) * T + PAD - X, h = (Math.max(...ys) + 1) * T + PAD - Y, on = new Set(tiles.map(([x, y]) => `${x},${y}`));
  const poured = (x, y) => falls.some((f) => x >= f.x && x < f.x + f.w && y < f.y + f.h);
  const rim = stream ? 1 : 0, held = (v, n) => (n ? Math.max(rim, Math.min(n - 1 - rim, v)) : v);   // 336: a farm's stream runs on under its hedge
  let m = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = held(Math.floor((X + i) / T), run?.w), y = held(Math.floor((Y + j) / T), run?.h); m[j * w + i] = on.has(`${x},${y}`) || poured(x, y) ? 1 : 0; }
  m = smooth(m, w, h, stream ? 5 : ROUND);
  const wet = (i, j) => {
    const px = X + i, py = Y + j, x = Math.floor(px / T), y = Math.floor(py / T);
    if (poured(x, y)) return on.has(`${x},${y}`);
    if (stream) { const at = (a, b) => m[Math.max(0, Math.min(h - 1, b)) * w + Math.max(0, Math.min(w - 1, a))]; return at(i, j) > narrow(px, py, at(i + 2, j) - at(i - 2, j), at(i, j + 2) - at(i, j - 2)); }
    if (run) return m[j * w + i] > 0.56 + wander(px, py);
    return m[j * w + i] > 0.5 + Math.sin(px * 0.31 + py * 0.17) * 0.035 + Math.sin(px * 0.13 - py * 0.29) * 0.035;   // never quite straight
  };
  const depth = distances(w, h, (i, j) => !wet(i, j));
  return { x: X, y: Y, w, h, depth };
}

// 335: the rocks standing in running water: [x, y, half width] on the map, clear of its banks and of a bridge, and between
// two tiles: a line is cast at the middle of one (systems/fishing.js).
function rocksIn(s, share, grid) {
  const R = rng(s.tiles.length * 31 + 9), out = [];
  for (const [x, y] of s.tiles) {
    const px = x * T - 1 + ((R() * 3) | 0), py = y * T + 3 + ((R() * 10) | 0), a = 2.6 + R() * 2.2, lucky = R() < share;
    if (!lucky || s.depth[(py - s.y) * s.w + px - s.x] < a + 3 || out.some(([i, j]) => Math.hypot(i - px, j - py) < 26)) continue;
    if (x < 2 || x > grid[0].length - 3 || [-2, -1, 0, 1, 2].some((k) => OVER.has(grid[y][x + k]))) continue;
    out.push([px, py, a]);
  }
  return out;
}
// Which way [x, y] the water runs at a tile, or null where it is still.
export function flowOf(mapId, x, y) {
  const flow = LOOKS[MAPS[mapId]?.ponds]?.flow;
  return flow || (MAPS[mapId]?.streams ? shapesOf(mapId).find((s) => s.flow?.has(`${x},${y}`))?.flow.get(`${x},${y}`) : null) || null;
}
// 336: a stream's tiles, each with the way its water runs: toward the nearest of the map's `streams.mouths`.
function streamOf(tiles, mouths) {
  const far = new Map(mouths.map((m) => [m.join(), 0])), on = new Set(tiles.map((t) => t.join())), list = [...mouths], at = (x, y, or) => far.get(`${x},${y}`) ?? or;
  for (const [x, y] of list) for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const k = `${x + a},${y + b}`; if (on.has(k) && !far.has(k)) { far.set(k, far.get(`${x},${y}`) + 1); list.push([x + a, y + b]); } }
  return new Map(tiles.map(([x, y]) => {
    const d = at(x, y, 0), fx = at(x - 1, y, d) - at(x + 1, y, d), fy = at(x, y - 1, d) - at(x, y + 1, d);
    const ways = [[0, Math.sign(fy)], [Math.sign(fx), 0]]; if (Math.abs(fx) > Math.abs(fy)) ways.reverse();
    return [`${x},${y}`, d && ways.find(([a, b]) => at(x + a, y + b, d) < d) || [0, Math.sign(fy) || 1]];   // never into its bank
  }));
}
const fordsOf = (map) => new Set((map.streams?.fords || []).map(String));
const lookOf = (mapId, tiles) => { const S = MAPS[mapId].streams; return LOOKS[S && tiles.some(([x, y]) => S.mouths.some(([a, b]) => a === x && b === y)) ? 'stream' : MAPS[mapId].ponds]; };
export const rocksOf = (mapId) => shapesOf(mapId).flatMap((s) => s.rocks || []);

const shapes = new Map();   // landKey -> its ponds' shapes (their tiles never change)
export const shapesOf = (mapId) => shapes.get(landKey(mapId)) || drain(shapeSteps(mapId));
function* shapeSteps(mapId) {   // 307: a pond at a time (core/slices.js)
  const key = landKey(mapId);
  if (shapes.has(key)) return shapes.get(key);
  const list = [], g = MAPS[mapId]?.grid;
  for (const tiles of LOOKS[MAPS[mapId]?.ponds] ? tilesOf(mapId) : []) {
    const look = lookOf(mapId, tiles), s = { tiles, look, ...pondShape(tiles, WATERFALLS[mapId], (look.flow || look.stream) && { w: g[0].length, h: g.length }, look.stream) };
    if (look.stream) { s.flow = streamOf(tiles, MAPS[mapId].streams.mouths); s.fords = fordsOf(MAPS[mapId]); }
    if (look.rocks) s.rocks = rocksIn(s, look.rocks, g);
    list.push(s); yield;
  }
  if (!shapes.has(key)) shapes.set(key, list);   // asked for meanwhile: the one already handed out stays
  return shapes.get(key);
}
const ponds = new Map();   // landKey -> its ponds, each a list of tiles
const tilesOf = (mapId) => { const key = landKey(mapId); if (!ponds.has(key)) ponds.set(key, pondsIn(MAPS[mapId].grid, !!LOOKS[MAPS[mapId].ponds].flow, fordsOf(MAPS[mapId]))); return ponds.get(key); };
const covered = new Map();
export function isPond(mapId, x, y) {
  if (!MAPS[mapId]?.ponds) return false;
  const key = landKey(mapId);
  if (!covered.has(key)) covered.set(key, new Set(tilesOf(mapId).flatMap((tiles) => tiles.map(([a, b]) => b * 4096 + a))));   // 307: from the tiles alone, no shape needed
  return covered.get(key).has(y * 4096 + x);
}

// Runs of open water [x, y, length] in px for a map whose banks are round (a pond here, or a pool in render/banks.js):
// what ripples and reflections are kept inside. Other water of the map is not in it.
export function openWater(mapId) {
  const out = [], map = MAPS[mapId];
  const row = (x0, x1, y, wet) => { for (let x = x0, from = -1; x <= x1; x++) { const w = x < x1 && wet(x, y); if (w && from < 0) from = x; if (!w && from >= 0) { out.push([from, y, x - from]); from = -1; } } };
  if (map?.pool) {
    for (const tiles of pondsIn(map.grid)) for (const [x, y] of tiles) { const deep = poolDepth(map, x, y); for (let j = 0; j < T; j++) row(x * T, (x + 1) * T, y * T + j, (a, b) => deep(a, b) >= 0.9); }
  } else for (const s of shapesOf(mapId)) for (let j = 0; j < s.h; j++) row(s.x, s.x + s.w, s.y + j, (a, b) => s.depth[j * s.w + a - s.x] > 1.5 && !s.rocks?.some(([x, y, w]) => ((a - x) / w) ** 2 + ((b - y) / (w * 0.75)) ** 2 <= 1) && !s.fords?.has(`${Math.floor(a / T)},${Math.floor(b / T)}`) && !OVER.has(map.grid[Math.floor(b / T)][Math.floor(a / T)]));
  return out;
}

// 350: what lies on the ice: snow the wind has left in drifts, cracks that fork, and the shine of it.
function iceOver(b, s, d, R) {
  const drift = (i, j) => { const x = s.x + i, y = s.y + j; return Math.sin(x * 0.043 + y * 0.021 + 2) + Math.sin(y * 0.13 - x * 0.017) * 0.8 + Math.sin(x * 0.11 + y * 0.09) * 0.35 > 1.25; };
  for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) if (d(i, j) > 5) { if (drift(i, j)) b.dot(i, j, SNOWED[0]); else if (drift(i, j - 1)) b.dot(i, j, SNOWED[1]); }
  const spot = () => { const [x, y] = s.tiles[(R() * s.tiles.length) | 0]; return [x * T - s.x + R() * T, y * T - s.y + R() * T]; };
  const crack = (i, j, way, n, forks) => {
    for (let k = 0; k < n; k++) {
      if (k % 5 === 4) way += (R() - 0.5) * 1.1;
      i += Math.cos(way); j += Math.sin(way) * 0.7;
      if (d(i | 0, j | 0) < 4) return;
      b.dot(i | 0, (j | 0) + 1, CRACK[0]).dot(i | 0, j | 0, CRACK[1]);
      if (forks && k > 5 && R() < 0.07) crack(i, j, way + (R() < 0.5 ? 0.9 : -0.9), n * 0.45, forks - 1);
    }
  };
  for (let n = 0; n < s.tiles.length / 16; n++) { const [i, j] = spot(), way = R() * 6.3; crack(i, j, way, 22, 2); crack(i, j, way + 2.6, 16, 1); }
  for (let n = 0; n < s.tiles.length / 7; n++) { const [i, j] = spot().map(Math.round); if (d(i, j) > 9 && !drift(i, j)) for (let k = 0; k < 5; k++) { b.dot(i + k, j - k, SNOWED[0]); if (k < 3) b.dot(i + k + 3, j - k + 1, SNOWED[0]); } }
}

const fordNear = (s, x, y) => Math.min(...[...s.fords].map((k) => { const [a, b] = k.split(',').map(Number); return Math.hypot(Math.max(0, a * T - x, x - a * T - 15), Math.max(0, b * T - y, y - b * T - 15)); }));   // px from a ford
function drawPond(s, mapId, season) {
  const look = s.look, runs = look.flow || look.stream, ice = freezes(mapId, season), c = look.tones ? { ...look.tones, ...(season === 'Winter' ? { bank: COLD.bank, stone: COLD.stone, blades: COLD.blades } : {}) } : ice ? FROZEN : season === 'Winter' ? { ...COLD, water: look.cold || COLD.water } : BLUE, blades = season === 'Autumn' ? DRY : c.blades, grid = MAPS[mapId].grid;
  const b = new Brush(s.w, s.h), d = (i, j) => (i < 0 || j < 0 || i >= s.w || j >= s.h ? 0 : s.depth[j * s.w + i]), R = rng(s.x * 7 + s.y * 13 + 5), edge = [];
  const falls = (i, reach) => (WATERFALLS[mapId] || []).some((f) => s.x + i > f.x * T - reach && s.x + i < (f.x + f.w) * T + reach);
  for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
    const v = d(i, j); if (!v) continue;
    const wave = Math.sin((s.x + i) * 0.11 + (s.y + j) * 0.05) * 0.8 + Math.sin((s.x + i) * 0.043 - (s.y + j) * 0.09) * 1.2;
    if (v <= 1.5) { b.dot(i, j, c.bank[0]); if (!falls(i, 10)) edge.push([i, j]); continue; }
    if (!d(i, j - (runs ? 3 : 4))) { b.dot(i, j, c.bank[1]); continue; }   // the far bank shows its face
    const deep = s.fords?.size ? Math.min(v, 2 + fordNear(s, s.x + i, s.y + j)) : v, e = deep + wave * Math.min(1, v / 8) + ((i + j) % 2 ? 0.7 : -0.7), k = STEPS.findIndex((to) => e < to);
    b.dot(i, j, c.water[k < 0 ? STEPS.length : k]);
  }
  for (const [x, y] of s.tiles) {
    const i = x * T - s.x + ((R() * 10) | 0), j = y * T - s.y + 3 + ((R() * 10) | 0);
    if (!runs && !ice && d(i, j) > 7 && d(i + 4, j) > 7) b.r(i, j, 4, 1, c.water[1]);   // a glint
    if (R() < look.pads && season !== 'Winter' && d(i, j) > 6 && d(i, j) < 22) b.r(i - 1, j + 1, 5, 3, '#4f8a3e').r(i, j, 3, 1, '#6aa84e').r(i - 1, j + 2, 1, 1, c.water[2]).r(i, j + 4, 3, 1, '#35662f').dot(i + 2, j, '#f2d6e4');
  }
  if (ice) iceOver(b, s, d, R);
  for (const [x, y, a] of s.rocks || []) {   // 335: dark under the water at its foot, foam where the stream meets it
    const i = x - s.x, j = y - s.y, [fx, fy] = look.flow || s.flow.get(`${Math.floor(x / T)},${Math.floor(y / T)}`);
    b.ball(i, j + 1.5, a + 1, a * 0.7 + 0.6, [c.water[4]]);
    b.ball(i - fx, j + 0.6 - fy, a + 0.6, a * 0.75, ['#e8f4f8']);
    b.ball(i, j, a, a * 0.75, c.stone);
  }
  for (const at of s.fords || []) {   // 336: stepping stones over the shallows, flat and worn
    const [x, y] = at.split(',').map(Number);
    for (const [a, q, n] of [[-2, 9, 2.8], [4, 7, 3.2], [11, 9, 3.4], [17, 7, 2.8]]) {
      const i = x * T - s.x + a, j = y * T - s.y + q;
      b.ball(i, j + 1.5, n + 0.7, n * 0.62 + 0.5, [d(i, j) > 1.5 ? c.water[1] : c.bank[1]]); b.ball(i, j, n, n * 0.62, c.stone);
    }
  }
  // stones in the bank and rushes growing from it, only where grass meets the water
  const hole = ICE[mapId], done = [];
  for (let n = 0; n < edge.length / 9; n++) {
    const [i, j] = edge[(R() * edge.length) | 0], roll = R(), x = Math.floor((s.x + i) / T), y = Math.floor((s.y + j) / T), size = 2.4 + R() * 1.2;
    if (hole && Math.abs(hole.x - x) < 2 && Math.abs(hole.y - y) < 2) continue;
    if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, q]) => !'gOT'.includes(grid[y + q]?.[x + a])) || done.some(([a, q]) => Math.hypot(a - i, q - j) < 8)) continue;
    done.push([i, j]);
    if (roll < look.stones) { b.ball(i, j + 1, size, size * 0.75, [c.bank[1]]); b.ball(i, j, size, size * 0.75, c.stone); }
    else if (roll < look.stones + look.tufts) for (const [a, h] of [[-2, 3], [-1, 5], [0, 4], [1, 6], [2, 3]]) b.r(i + a, j - h + 1, 1, h, blades[(a + 3) % 2]).dot(i + a + Math.sign(a), j - h, blades[2]);
  }
  const cv = Object.assign(document.createElement('canvas'), { width: s.w, height: s.h });
  b.paint(cv.getContext('2d'), 0, 0);
  return cv;
}
const drawn = new Map();   // `${map}-${season}` -> its ponds, painted once
export function* pondSteps(g, mapId, season) {
  const key = `${landKey(mapId)}-${season}`;
  if (!drawn.has(key)) {
    const list = [];
    for (const s of yield* shapeSteps(mapId)) { list.push({ x: s.x, y: s.y, cv: drawPond(s, mapId, season) }); yield; }
    drawn.set(key, list);
  }
  for (const p of drawn.get(key)) g.drawImage(p.cv, p.x, p.y);
}
