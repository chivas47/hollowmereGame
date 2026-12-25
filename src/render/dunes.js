// Roadmap 276: the Dunes' own art (data/dunes.js): the mirrors and the beam they carry, stone
// eyes and chests as tiles (render/tiles.js PROP_ART), dig marks and blown sand over them. The land and its landmarks
// are pictures: render/dunesLand.js, render/dunesMarks.js.
import { T } from '../core/constants.js';
import { r } from './pixel.js';
import { TILE } from '../data/tiles.js';

const at = (f) => (g, x, y, p) => f((a, b, w, h, c) => r(g, x * T + a, y * T + b, w, h, c), x, y, p);
const shade = (d, y = 13) => d(2, y, 12, 2, 'rgba(60,36,16,.3)');

// A ridge: a pale top where more rock lies south of it, else a banded face, lit from the top left.
const BANDS = ['#d9a066', '#c98a52', '#d3965c', '#b87a46', '#c5854e', '#a86c3e'];
const sandstone = at((d, x, y, p) => { d(0, 0, 16, 16, '#d49564'); if (p?.grid?.[y + 1]?.[x] !== TILE.sandstone) { d(0, 4, 16, 12, '#9f5c40'); d(0, 4, 16, 1, '#f5cd9b'); } });   // until its pictures load (render/dunesLand.js, 273)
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
  d(2, 14, 12, 1, '#ebca96');
});
const chest = (open) => at((d) => {
  shade(d, 14); d(2, 5, 12, 9, '#8a5a30'); d(2, 5, 12, 1, '#b8804a'); d(2, 9, 12, 1, '#d99a3e'); d(3, 5, 1, 9, '#d99a3e'); d(12, 5, 1, 9, '#d99a3e'); d(2, 13, 12, 1, '#5a3818');
  if (open) { d(2, 2, 12, 3, '#6e4422'); d(3, 5, 10, 4, '#1e120a'); } else { d(3, 3, 10, 2, '#a06a3a'); d(7, 8, 2, 3, '#ffe08a'); }
});
const vaultDoor = at((d) => { d(0, 0, 16, 16, '#7a6238'); d(0, 0, 16, 2, '#c2a670'); d(0, 0, 1, 16, '#a88a5a'); d(15, 0, 1, 16, '#4a3820'); d(3, 4, 10, 9, '#8f7448'); d(5, 7, 6, 3, '#4a3820'); d(5, 8, 6, 1, '#d99a3e'); });
// 272: a lens in a bronze hoop on a foot; the light that goes through it hangs in it
const glassEye = (lit) => at((d) => {
  shade(d, 14); d(5, 12, 6, 3, '#8f7448'); d(5, 12, 6, 1, '#c2a670'); d(7, 11, 2, 1, '#7a4a20');
  for (const [a, b, w, h] of [[5, 1, 6, 1], [3, 2, 2, 1], [11, 2, 2, 1], [2, 3, 1, 6], [13, 3, 1, 6], [3, 9, 2, 1], [11, 9, 2, 1], [5, 10, 6, 1]]) d(a, b, w, h, b < 4 ? '#ffd98a' : '#b8863e');
  d(3, 3, 10, 6, lit ? '#ffe9a0' : '#3f6f78'); d(5, 2, 6, 8, lit ? '#ffe9a0' : '#3f6f78'); d(5, 4, 4, 3, lit ? '#fffbe0' : '#5e9aa0'); d(5, 3, 2, 2, lit ? '#ffffff' : '#bfe4e4');
});
const sunStair = at((d) => { d(0, 0, 16, 16, '#7a6238'); d(0, 0, 16, 2, '#c2a670'); d(2, 2, 12, 14, '#0c0806'); for (let i = 0; i < 4; i++) { d(3 + i, 13 - i * 3, 10 - i * 2, 2, ['#8f7448', '#6e5834', '#4a3a22', '#2e2416'][i]); d(3 + i, 13 - i * 3, 10 - i * 2, 1, ['#c2a670', '#8f7448', '#6e5834', '#3e301c'][i]); } });
const nothing = () => {}, byPlace = (cave) => (g, x, y, p) => { if (p?.theme) cave(g, x, y, p); };   // drawn whole by systems/dunes.js, among everyone
export const DUNE_ART = { [TILE.sandstone]: sandstone, [TILE.duneRuin]: nothing, [TILE.sunWell]: sunWell, [TILE.sunMirror]: mirror(false), [TILE.sunMirrorTurned]: mirror(true), [TILE.sunEye]: eye(false), [TILE.sunEyeLit]: eye(true),
  [TILE.sister]: byPlace(sister), [TILE.sunGate]: nothing, [TILE.duneChest]: chest(false), [TILE.duneChestOpen]: chest(true), [TILE.palm]: nothing, [TILE.restStone]: nothing, [TILE.vaultDoor]: vaultDoor, [TILE.rib]: nothing, [TILE.beastSkull]: nothing,
  [TILE.glassEye]: glassEye(false), [TILE.glassEyeLit]: glassEye(true), [TILE.sunStair]: sunStair, [TILE.wagon]: nothing };   // 272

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
// 272: over the whole view on a windy day: the light gone brown, and sand in sheets across it.
export function drawStorm(c, w, h, t) {
  r(c, 0, 0, w * T, h * T, 'rgba(176,116,54,.36)');
  for (let i = 0; i < 260; i++) {
    const y = (i * 61.7) % (h * T), n = 26 + (i % 5) * 16, x = (i * 197 + t * (190 + (i % 7) * 34)) % (w * T + 200) - 120;
    r(c, Math.round(x), Math.round(y + Math.sin(t * 1.4 + i) * 6), n, i % 4 ? 1 : 2, `rgba(255,232,180,${0.16 + (i % 3) * 0.09})`);
  }
}
// 272: the dark the Sunless King wears until the sun finds him, coming off him in rags.
export function drawKing(c, m, top, t) {
  if (!m.shade) return;
  for (let i = 0; i < 34; i++) { const a = i * 2.4 + t * (0.6 + (i % 3) * 0.2), q = 16 + (i % 4) * 5, u = (i * 0.37 + t * 0.5) % 1, n = 6 - (i % 3); r(c, Math.round(m.x + Math.cos(a) * q) - 3, Math.round(m.y - top * 0.45 + Math.sin(a) * q * 1.1 - u * 10) - 3, n, n, `rgba(8,5,18,${0.8 - u * 0.5})`); }
}
