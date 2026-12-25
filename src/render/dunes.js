// Roadmap 269: the Dunes' own art (data/dunes.js): ridges of sandstone, old masonry, the mirrors and the beam they
// carry, stone eyes, the standing stones, the Buried Gate, palms and chests as tiles (render/tiles.js PROP_ART); the
// beast's ribs and skull, dig marks and blown sand over them.
import { T } from '../core/constants.js';
import { r, rng } from './pixel.js';
import { TILE } from '../data/tiles.js';

const at = (f) => (g, x, y, p) => f((a, b, w, h, c) => r(g, x * T + a, y * T + b, w, h, c), x, y, p);
const shade = (d, y = 13) => d(2, y, 12, 2, 'rgba(60,36,16,.3)');

// A ridge: a pale top where more rock lies south of it, else a banded face, lit from the top left.
const BANDS = ['#d9a066', '#c98a52', '#d3965c', '#b87a46', '#c5854e', '#a86c3e'];
const sandstone = at((d, x, y, p) => {
  const g = p?.grid, rock = (a, b) => { const t = g?.[y + b]?.[x + a]; return t === undefined || t === TILE.sandstone; }, R = rng(x * 71 + y * 137 + 5);
  if (rock(0, 1)) {
    d(0, 0, T, T, '#e0ae74');
    for (let i = 0; i < 5; i++) d(R() * 12 | 0, R() * 15 | 0, 2 + (R() * 3 | 0), 1, R() < 0.5 ? '#ecc08a' : '#cc985e');
    if (R() < 0.18) { const a = 2 + (R() * 8 | 0), b = 3 + (R() * 8 | 0); d(a, b, 4, 3, '#cc985e'); d(a, b, 4, 1, '#f0ca96'); d(a, b + 3, 4, 1, '#a8713f'); }
  } else {
    for (let j = 0; j < 6; j++) { const k = (x >> 2) % 2; d(0, 2 + j * 2 + (j > 2 ? k : 0), T, 3, BANDS[j]); }
    d(0, 0, T, 3, '#ecc08a'); d(0, 3, T, 1, '#a8713f'); d(0, 13, T, 1, '#8a5530');
    for (let i = 0; i < 3; i++) d(R() * 14 | 0, 5 + (R() * 7 | 0), 1, 2 + (R() * 3 | 0), '#8f5a34');
    d(0, 14, T, 2, '#e3cf9a'); for (let i = 0; i < 4; i++) d(i * 4 + (R() * 2 | 0), 13, 2, 1, '#e3cf9a');   // sand drifted against its foot
  }
  if (!rock(0, -1)) { d(0, 0, T, 1, '#f8dcae'); }
  if (!rock(-1, 0)) { d(0, 0, 1, 14, '#f0ca96'); }
  if (!rock(1, 0)) { d(15, 0, 1, 14, '#8a5530'); d(14, 1, 1, 12, '#b87a46'); }
});
const ruin = at((d, x, y) => {
  const R = rng(x * 31 + y * 17);
  d(0, 14, 16, 2, 'rgba(60,36,16,.3)'); d(0, 0, 16, 15, '#b89a6a'); d(0, 0, 16, 2, '#dcc494'); d(0, 0, 1, 15, '#d0b484'); d(15, 1, 1, 14, '#866a42');
  d(0, 7, 16, 1, '#866a42'); d(y % 2 ? 5 : 9, 2, 1, 5, '#866a42'); d(y % 2 ? 11 : 4, 8, 1, 6, '#866a42');
  if (R() < 0.5) { d(3, 9, 5, 4, '#9a7c50'); d(4, 10, 3, 1, '#6e5430'); d(5, 11, 1, 1, '#6e5430'); }
  if (R() < 0.4) d(R() * 11 | 0, 13, 5, 2, '#e3cf9a');
});
const sunWell = at((d) => { d(0, 0, 16, 15, '#a88a5a'); d(0, 0, 16, 2, '#dcc494'); d(2, 3, 12, 10, '#7a5e38'); d(4, 5, 12, 6, '#ffe9a0'); d(6, 6, 10, 4, '#fffbe0'); d(0, 14, 16, 2, 'rgba(60,36,16,.3)'); });
// A plate of bronze on a stone foot, seen from above, its bright side a line from corner to corner.
const mirror = (turned) => at((d) => {
  shade(d, 14); d(4, 10, 8, 5, '#8f7448'); d(4, 10, 8, 1, '#c2a670'); d(5, 14, 6, 1, '#5e4a2c');
  for (let i = 0; i < 13; i++) { const a = turned ? 1 + i : 13 - i; d(a, 1 + i, 3, 2, '#7a4a20'); }
  for (let i = 0; i < 13; i++) { const a = turned ? 1 + i : 13 - i; d(a, i, 2, 2, '#d99a3e'); d(a, i, 1, 1, i % 4 === 1 ? '#fffbe0' : '#ffd98a'); }
});
const eye = (lit) => at((d) => {
  shade(d, 14); d(1, 2, 14, 12, '#9a7c50'); d(1, 2, 14, 2, '#d0b484'); d(14, 3, 1, 11, '#6e5430');
  d(3, 6, 10, 5, lit ? '#fff3b8' : '#5e4a2c'); d(5, 5, 6, 7, lit ? '#fff3b8' : '#5e4a2c');
  if (lit) { d(6, 6, 4, 5, '#f0a030'); d(7, 7, 2, 3, '#fffbe0'); } else { d(3, 8, 10, 1, '#c2a670'); d(5, 9, 6, 1, '#8f7448'); }
});
const sister = at((d, x) => {
  const n = x % 3; shade(d, 14);
  d(3, 1 + n, 10, 14 - n, '#a08a6c'); d(4, n, 7, 2, '#c8b28e'); d(3, 1 + n, 2, 12 - n, '#c8b28e'); d(12, 2 + n, 1, 12 - n, '#6a583e');
  for (const y of [5, 7, 9, 11]) d(6, y, y % 4 === 1 ? 5 : 4, 1, '#54442e');
  d(2, 14, 12, 1, '#e3cf9a');
});
const chest = (open) => at((d) => {
  shade(d, 14); d(2, 5, 12, 9, '#8a5a30'); d(2, 5, 12, 1, '#b8804a'); d(2, 9, 12, 1, '#d99a3e'); d(3, 5, 1, 9, '#d99a3e'); d(12, 5, 1, 9, '#d99a3e'); d(2, 13, 12, 1, '#5a3818');
  if (open) { d(2, 2, 12, 3, '#6e4422'); d(3, 5, 10, 4, '#1e120a'); } else { d(3, 3, 10, 2, '#a06a3a'); d(7, 8, 2, 3, '#ffe08a'); }
});
const palm = at((d, x) => {
  const k = x % 2 ? 1 : -1; d(3, 14, 10, 2, 'rgba(60,36,16,.3)');
  for (let i = 0; i < 10; i++) { const a = 7 + Math.round((k * (9 - i)) / 5); d(a, 5 + i, 3, 1, i % 3 ? '#9a6e40' : '#7a5230'); d(a, 5 + i, 1, 1, '#c0925a'); }
  const c = 8 + k * 2;
  for (const [a, b, w, h] of [[-8, 1, 6, 2], [-6, -1, 5, 2], [2, 1, 6, 2], [1, -1, 5, 2], [-9, 3, 3, 3], [6, 3, 3, 3], [-2, -2, 4, 3], [-4, 3, 3, 3], [2, 3, 3, 3]]) d(c + a, 3 + b, w, h, '#4a8a3a');
  for (const [a, b, w] of [[-8, 1, 5], [-6, -1, 4], [2, 1, 5], [1, -1, 4], [-2, -2, 3]]) d(c + a, 3 + b, w, 1, '#7cba54');
  d(c - 2, 6, 2, 2, '#b5562a'); d(c + 1, 6, 2, 2, '#8a3f1e');   // dates
});
const restStone = at((d) => { shade(d, 13); d(1, 6, 14, 8, '#a08a6c'); d(1, 6, 14, 2, '#d8c49e'); d(14, 7, 1, 7, '#6a583e'); d(9, 3, 3, 4, '#3f8a8a'); d(9, 3, 3, 1, '#8ad0c8'); });
const vaultDoor = at((d) => { d(0, 0, 16, 16, '#7a6238'); d(0, 0, 16, 2, '#c2a670'); d(0, 0, 1, 16, '#a88a5a'); d(15, 0, 1, 16, '#4a3820'); d(3, 4, 10, 9, '#8f7448'); d(5, 7, 6, 3, '#4a3820'); d(5, 8, 6, 1, '#d99a3e'); });
// 270: a lens in a bronze hoop on a foot; the light that goes through it hangs in it
const glassEye = (lit) => at((d) => {
  shade(d, 14); d(5, 12, 6, 3, '#8f7448'); d(5, 12, 6, 1, '#c2a670'); d(7, 11, 2, 1, '#7a4a20');
  for (const [a, b, w, h] of [[5, 1, 6, 1], [3, 2, 2, 1], [11, 2, 2, 1], [2, 3, 1, 6], [13, 3, 1, 6], [3, 9, 2, 1], [11, 9, 2, 1], [5, 10, 6, 1]]) d(a, b, w, h, b < 4 ? '#ffd98a' : '#b8863e');
  d(3, 3, 10, 6, lit ? '#ffe9a0' : '#3f6f78'); d(5, 2, 6, 8, lit ? '#ffe9a0' : '#3f6f78'); d(5, 4, 4, 3, lit ? '#fffbe0' : '#5e9aa0'); d(5, 3, 2, 2, lit ? '#ffffff' : '#bfe4e4');
});
const sunStair = at((d) => { d(0, 0, 16, 16, '#7a6238'); d(0, 0, 16, 2, '#c2a670'); d(2, 2, 12, 14, '#0c0806'); for (let i = 0; i < 4; i++) { d(3 + i, 13 - i * 3, 10 - i * 2, 2, ['#8f7448', '#6e5834', '#4a3a22', '#2e2416'][i]); d(3 + i, 13 - i * 3, 10 - i * 2, 1, ['#c2a670', '#8f7448', '#6e5834', '#3e301c'][i]); } });
const nothing = () => {}, byPlace = (cave) => (g, x, y, p) => { if (p?.theme) cave(g, x, y, p); };   // drawn whole by systems/dunes.js, among everyone
export const DUNE_ART = { [TILE.sandstone]: sandstone, [TILE.duneRuin]: ruin, [TILE.sunWell]: sunWell, [TILE.sunMirror]: mirror(false), [TILE.sunMirrorTurned]: mirror(true), [TILE.sunEye]: eye(false), [TILE.sunEyeLit]: eye(true),
  [TILE.sister]: byPlace(sister), [TILE.sunGate]: nothing, [TILE.duneChest]: chest(false), [TILE.duneChestOpen]: chest(true), [TILE.palm]: palm, [TILE.restStone]: restStone, [TILE.vaultDoor]: vaultDoor, [TILE.rib]: nothing, [TILE.beastSkull]: nothing,
  [TILE.glassEye]: glassEye(false), [TILE.glassEyeLit]: glassEye(true), [TILE.sunStair]: sunStair, [TILE.wagon]: nothing };   // 270

// The beam from corner to corner, dust turning in it.
export function drawBeam(c, pts, t) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1].map((v) => v * T + 8), [bx, by] = pts[i].map((v) => v * T + 8), flat = ay === by, x = Math.min(ax, bx), y = Math.min(ay, by), n = Math.abs(bx - ax) + Math.abs(by - ay);
    for (const [w, a] of [[8, 0.13], [4, 0.3], [2, 0.55]]) { if (flat) r(c, x, y - w / 2, n, w, `rgba(255,214,110,${a})`); else r(c, x - w / 2, y, w, n, `rgba(255,214,110,${a})`); }
    for (let k = 0; k < n / 14; k++) { const s = (k * 14 + t * 9 + i * 5) % n, o = Math.round(Math.sin(k * 2.3 + t) * 3); r(c, flat ? x + s : x + o, flat ? y + o : y + s, 1, 1, 'rgba(255,250,220,.9)'); }
  }
  c.restore();
}
// One great rib: its foot on tile (x, y), arching up and over three tiles, higher toward the middle of the beast.
export function drawRib(c, x, y, i) {
  const X = x * T + 5, base = y * T + 14, h = [34, 42, 46, 42, 33][i % 5];
  r(c, X - 3, base - 1, 13, 3, 'rgba(60,36,16,.3)');
  for (let k = 0; k < h; k++) {
    const u = k / h, bend = Math.round(Math.sin(u * 1.9) * 9), w = Math.max(3, Math.round(8 - u * 5));
    r(c, X + bend, base - k, w, 1, '#e9dfc4'); r(c, X + bend, base - k, 1, 1, '#fffaf0'); r(c, X + bend + w - 1, base - k, 1, 1, '#a8977a');
    if (k % 9 === 4) r(c, X + bend + 1, base - k, Math.max(1, w - 3), 1, '#cbbd9c');
  }
  r(c, X - 2, base - 2, 10, 3, '#e3cf9a'); r(c, X, base - 3, 5, 1, '#e3cf9a');
}
// The skull, three tiles tall, facing west, half sunk; glint: the disc still in its eye.
export function drawSkull(c, x, y, glint) {
  const X = x * T, Y = y * T, d = (a, b, w, h, col) => r(c, X + a, Y + b, w, h, col);
  d(-8, 43, 46, 5, 'rgba(60,36,16,.3)');
  // the dome, a row at a time, rounder behind; then the long snout
  for (let j = 0; j < 34; j++) { const u = (j - 15) / 19, w = Math.round(17 * Math.sqrt(Math.max(0.15, 1 - u * u))); d(17 - w, j, w * 2, 1, j < 3 ? '#fffaf0' : j > 27 ? '#d8cbaa' : '#e9dfc4'); d(17 + w - 4, j, 4, 1, '#b8a888'); d(17 - w, j, 2, 1, '#f8f2e0'); }
  for (let j = 0; j < 17; j++) { const a = -12 + Math.round(Math.abs(j - 9) * 0.5) + (j < 4 ? 8 - j * 2 : 0); d(a, 15 + j, 18 - a, 1, j < 5 ? '#f8f2e0' : j > 13 ? '#d8cbaa' : '#e9dfc4'); }
  for (const [a, b, w, h] of [[25, -4, 6, 8], [28, -10, 5, 8], [31, -16, 4, 8], [34, -20, 2, 6]]) { d(a, b, w, h, '#cbbd9c'); d(a, b, 2, h, '#fffaf0'); }   // a horn
  d(9, 9, 9, 13, '#2e2218'); d(7, 11, 13, 9, '#2e2218'); d(7, 11, 2, 1, '#8f7f62'); d(9, 8, 9, 1, '#a8977a');
  d(-9, 20, 4, 3, '#4a3a28'); d(-8, 23, 2, 1, '#4a3a28'); d(21, 22, 6, 1, '#b8a888'); d(23, 23, 1, 5, '#b8a888');
  if (glint) { d(11, 14, 5, 5, '#d99a3e'); d(12, 14, 2, 1, '#fffbe0'); d(12, 16, 2, 2, '#8a5a1e'); }
  for (let i = 0; i < 7; i++) { const h = 7 - (i % 2) * 2; d(-9 + i * 5, 32, 3, h, '#f6eed8'); d(-9 + i * 5, 32, 1, h, '#fffaf0'); d(-6 + i * 5, 32, 2, 3, '#6e5e44'); }
  d(-14, 41, 54, 6, '#e3cf9a'); d(-10, 39, 16, 2, '#e3cf9a'); d(18, 38, 18, 3, '#e3cf9a'); d(-8, 41, 10, 1, '#f0e2b8'); d(20, 39, 10, 1, '#f0e2b8');
}
// The Three Sisters, each taller than you, each with a face turned the way she looks: east, at her own feet, north.
export function drawSister(c, x, y, i) {
  const X = x * T, base = y * T + 15, h = [44, 32, 38][i], lean = [0, 5, 0][i], d = (a, b, w, k, col) => r(c, X + a, base - b, w, k, col);
  d(-1, 1, 19, 3, 'rgba(60,36,16,.3)');
  for (let j = 0; j < h; j++) { const u = j / h, w = Math.round(13 - u * 3 - (j > h - 4 ? (j - h + 4) * 2 : 0)), a = 8 - (w >> 1) + Math.round(u * lean); d(a, j, w, 1, '#a08a6c'); d(a, j, 3, 1, '#c8b28e'); d(a + w - 2, j, 2, 1, '#6a583e'); }
  const f = h - 10, o = Math.round(lean * 0.8);
  d(5 + o, f + 2, 7, 1, '#54442e');   // a brow, and eyes that look her way
  if (i === 0) { d(8 + o, f, 1, 2, '#2e2218'); d(11 + o, f, 1, 2, '#2e2218'); d(12 + o, f - 3, 2, 2, '#c8b28e'); } else if (i === 1) { d(5 + o, f - 2, 2, 1, '#2e2218'); d(9 + o, f - 2, 2, 1, '#2e2218'); d(6 + o, f - 6, 4, 1, '#54442e'); } else { d(5, f + 4, 2, 2, '#2e2218'); d(9, f + 4, 2, 2, '#2e2218'); }
  for (let k = 0; k < 4; k++) d(5, 16 - k * 3, k % 2 ? 5 : 7, 1, '#54442e');
  d(0, 1, 16, 2, '#e3cf9a'); d(2, 3, 5, 1, '#e3cf9a');
}
// The Buried Gate: three tiles wide and three tall, a sun over it; a socket fills for each disc found.
export function drawGate(c, x, y, open, discs) {
  const X = x * T, Y = (y - 2) * T, d = (a, b, w, h, col) => r(c, X + a, Y + b, w, h, col);
  d(-8, 4, 64, 44, '#b89a6a'); d(-10, 0, 68, 6, '#dcc494'); d(-10, 5, 68, 2, '#866a42'); d(-8, 6, 3, 42, '#dcc494'); d(53, 6, 3, 42, '#866a42');
  for (const b of [16, 26, 36]) { d(-5, b, 6, 1, '#866a42'); d(47, b, 6, 1, '#866a42'); }
  d(1, 10, 46, 38, '#3a2614');
  if (open) { d(5, 14, 38, 34, '#120c08'); d(22, 14, 4, 30, 'rgba(255,220,130,.35)'); d(23, 14, 2, 32, 'rgba(255,240,190,.6)'); }
  else {
    d(3, 12, 42, 36, '#7a5228'); d(3, 12, 42, 2, '#b8863e'); d(23, 12, 2, 36, '#2a1a0c');
    for (const a of [5, 27]) { d(a, 16, 16, 1, '#b8863e'); d(a, 38, 16, 1, '#b8863e'); d(a, 16, 1, 22, '#b8863e'); d(a + 15, 16, 1, 22, '#5a3a1a'); }
    for (let i = 0; i < 3; i++) { const a = 6 + i * 13; d(a + 1, 23, 8, 10, '#b8863e'); d(a, 24, 10, 8, '#b8863e'); d(a + 2, 25, 6, 6, i < discs ? '#ffd98a' : '#2a1a0c'); if (i < discs) d(a + 3, 26, 2, 2, '#fffbe0'); }
  }
  d(19, -6, 10, 10, '#d99a3e'); d(21, -8, 6, 14, '#d99a3e'); d(17, -4, 14, 6, '#d99a3e'); d(21, -5, 6, 7, '#ffd98a');   // the sun
  d(-12, 44, 22, 5, '#e3cf9a'); d(-8, 41, 12, 3, '#e3cf9a'); d(36, 45, 24, 4, '#e3cf9a'); d(42, 42, 14, 3, '#e3cf9a');
}
export function drawDig(c, x, y) {
  const X = x * T, Y = y * T;
  r(c, X + 3, Y + 6, 10, 5, 'rgba(150,104,56,.35)');
  for (const [a, b] of [[4, 5], [6, 7], [8, 5], [10, 7], [5, 10], [9, 10]]) r(c, X + a, Y + b, 2, 1, '#8a6236');
}
// Sand on the wind, close to the ground, and the shine of heat off it.
export function drawBlown(c, w, h, t) {
  for (let i = 0; i < 90; i++) {
    const y = (i * 97.3) % (h * T), x = (i * 263 + t * (38 + (i % 5) * 9)) % (w * T + 60) - 30, n = 8 + (i % 4) * 6;
    r(c, Math.round(x), Math.round(y + Math.sin(t * 0.8 + i) * 4), n, 1, `rgba(255,240,200,${0.16 + (i % 3) * 0.07})`);
  }
}
// 270: the lost wagon, two tiles wide: its bed tipped into a drift, one wheel up, the cover in rags. empty: gone through.
export function drawWagon(c, x, y, empty, t) {
  const X = x * T, Y = y * T, d = (a, b, w, h, col) => r(c, X + a, Y + b, w, h, col);
  d(-2, 12, 38, 4, 'rgba(60,36,16,.3)');
  for (let i = 0; i < 28; i++) d(2 + i, 3 + (i >> 3), 1, 8, i % 7 === 0 ? '#5a3818' : '#8a5a30'); for (let i = 0; i < 28; i += 1) d(2 + i, 2 + (i >> 3), 1, 1, '#b8804a');
  for (const a of [4, 13, 22]) { d(a, -9 + (a >> 3), 1, 12, '#5a3818'); d(a + 1, -10 + (a >> 3), 7, 1, '#5a3818'); }
  const f = Math.round(Math.sin(t * 5)); d(5, -9, 8, 7, '#e6d4aa'); d(5, -9, 8, 1, '#fbf0d2'); d(14, -8, 6 + f, 4, '#cbb384'); d(14, -4, 3 + f, 3, '#cbb384');
  if (!empty) { d(12, -1, 7, 5, '#b5562a'); d(12, -1, 7, 1, '#dc8a4a'); d(20, 0, 5, 4, '#d99a3e'); d(20, 0, 5, 1, '#ffd98a'); }
  for (const [a, b, w, h] of [[24, 3, 6, 1], [22, 4, 2, 2], [30, 4, 2, 2], [21, 6, 1, 5], [32, 6, 1, 5], [22, 11, 2, 2], [30, 11, 2, 2], [24, 13, 6, 1], [26, 4, 1, 9], [22, 8, 10, 1]]) d(a, b, w, h, '#4a2e16'); d(26, 7, 2, 2, '#b8863e');
  d(-3, 11, 22, 5, '#e3cf9a'); d(1, 9, 12, 2, '#e3cf9a'); d(2, 9, 8, 1, '#f0e2b8');
}
// 270: over the whole view on a windy day: the light gone brown, and sand in sheets across it.
export function drawStorm(c, w, h, t) {
  r(c, 0, 0, w * T, h * T, 'rgba(176,116,54,.36)');
  for (let i = 0; i < 260; i++) {
    const y = (i * 61.7) % (h * T), n = 26 + (i % 5) * 16, x = (i * 197 + t * (190 + (i % 7) * 34)) % (w * T + 200) - 120;
    r(c, Math.round(x), Math.round(y + Math.sin(t * 1.4 + i) * 6), n, i % 4 ? 1 : 2, `rgba(255,232,180,${0.16 + (i % 3) * 0.09})`);
  }
}
// 270: the dark the Sunless King wears until the sun finds him, coming off him in rags.
export function drawKing(c, m, top, t) {
  if (!m.shade) return;
  for (let i = 0; i < 34; i++) { const a = i * 2.4 + t * (0.6 + (i % 3) * 0.2), q = 16 + (i % 4) * 5, u = (i * 0.37 + t * 0.5) % 1, n = 6 - (i % 3); r(c, Math.round(m.x + Math.cos(a) * q) - 3, Math.round(m.y - top * 0.45 + Math.sin(a) * q * 1.1 - u * 10) - 3, n, n, `rgba(8,5,18,${0.8 - u * 0.5})`); }
}
