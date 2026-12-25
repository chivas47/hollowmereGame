// Roadmap 276: what is still drawn by code in the Dunes: the beam, dig marks, blown sand, the storm and the
// King's dark. The rest are pictures: render/dunesLand.js, dunesMarks.js, sunVault.js.
import { T } from '../core/constants.js';
import { r } from './pixel.js';
import { TILE } from '../data/tiles.js';

const at = (f) => (g, x, y, p) => f((a, b, w, h, c) => r(g, x * T + a, y * T + b, w, h, c), x, y, p);

// A ridge: a pale top where more rock lies south of it, else a banded face, lit from the top left.
const sandstone = at((d, x, y, p) => { d(0, 0, 16, 16, '#d49564'); if (p?.grid?.[y + 1]?.[x] !== TILE.sandstone) { d(0, 4, 16, 12, '#9f5c40'); d(0, 4, 16, 1, '#f5cd9b'); } });   // until its pictures load (render/dunesLand.js, 273)
const nothing = () => {};   // pictures standing among everyone: systems/dunes.js, systems/sunPieces.js
export const DUNE_ART = { [TILE.sandstone]: sandstone, ...Object.fromEntries(['duneRuin', 'sunWell', 'sunMirror', 'sunMirrorTurned', 'sunEye', 'sunEyeLit', 'sister', 'sunGate', 'duneChest', 'duneChestOpen', 'palm', 'restStone', 'vaultDoor', 'rib', 'beastSkull',
  'glassEye', 'glassEyeLit', 'sunStair', 'wagon', 'hoard'].map((k) => [TILE[k], nothing])) };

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
// 279: over the whole view on a windy day: the light gone brown, and sand in sheets across it.
export function drawStorm(c, w, h, t) {
  r(c, 0, 0, w * T, h * T, 'rgba(176,116,54,.36)');
  for (let i = 0; i < 260; i++) {
    const y = (i * 61.7) % (h * T), n = 26 + (i % 5) * 16, x = (i * 197 + t * (190 + (i % 7) * 34)) % (w * T + 200) - 120;
    r(c, Math.round(x), Math.round(y + Math.sin(t * 1.4 + i) * 6), n, i % 4 ? 1 : 2, `rgba(255,232,180,${0.16 + (i % 3) * 0.09})`);
  }
}
// 279: the dark the Sunless King wears until the sun finds him, coming off him in rags.
export function drawKing(c, m, top, t) {
  if (!m.shade) return;
  for (let i = 0; i < 34; i++) { const a = i * 2.4 + t * (0.6 + (i % 3) * 0.2), q = 16 + (i % 4) * 5, u = (i * 0.37 + t * 0.5) % 1, n = 6 - (i % 3); r(c, Math.round(m.x + Math.cos(a) * q) - 3, Math.round(m.y - top * 0.45 + Math.sin(a) * q * 1.1 - u * 10) - 3, n, n, `rgba(8,5,18,${0.8 - u * 0.5})`); }
}
