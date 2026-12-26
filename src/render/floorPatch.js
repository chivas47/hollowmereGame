// 317: a painted floor (data/quarryFloor.js) shown in the patches of its stone on another map, a farm layout's quarry. The
// terrain sheet draws the patch and its broken edge as it always did; the picture is then laid inside that edge, so
// a sheet or a floor painted anew needs nothing here.
import { FLOORS } from '../data/quarryFloor.js';
import { ready, sheet } from './sheets.js';

const RIM = 2;   // px of the terrain sheet's own edge left showing
const masks = new WeakMap();   // the sheet's image -> its corner pieces, solid where the picture goes
function maskOf(img, sx, sy, s) {
  const known = masks.get(img) || masks.set(img, new Map()).get(img), key = `${sx},${sy}`;
  if (known.has(key)) return known.get(key);
  const cv = Object.assign(document.createElement('canvas'), { width: s, height: s }), g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, sx, sy, s, s, 0, 0, s, s);
  const d = g.getImageData(0, 0, s, s), solid = Array.from({ length: s * s }, (_, i) => d.data[i * 4 + 3] > 127);
  const inside = (x, y) => { for (let b = -RIM; b <= RIM; b++) for (let a = -RIM; a <= RIM; a++) { const u = x + a, v = y + b; if (u >= 0 && v >= 0 && u < s && v < s && !solid[v * s + u]) return false; } return true; };
  for (let i = 0; i < s * s; i++) d.data[i * 4 + 3] = inside(i % s, Math.floor(i / s)) ? 255 : 0;
  g.putImageData(d, 0, 0); known.set(key, cv);
  return cv;
}
let scratch = null;
// For terrainSteps (render/tiles.js): (terrain, the piece's place on the sheet, the corner of tiles it covers), or null
// while the map has no patches or the picture has not loaded.
export function floorPatches(g, map, img, s, season) {
  const P = map.patches;
  if (!P?.list.length || !P.list.every((p) => ready(FLOORS[p.floor].sheet))) return null;
  return (t, whole, sx, sy, x, y) => {
    if (t !== 'quarry') return;
    const p = P.at.get(`${x},${y}`) || P.at.get(`${x - 1},${y}`) || P.at.get(`${x},${y - 1}`) || P.at.get(`${x - 1},${y - 1}`);
    if (!p) return;
    const F = FLOORS[p.floor], X = x * s - s / 2, Y = y * s - s / 2;
    const fx = (x - p.x + p.from[0]) * s - s / 2, fy = (y - p.y + p.from[1]) * s - s / 2 + (season === 'Winter' ? F.snow : F.bare), pic = sheet(F.sheet).img;
    if (whole) { g.drawImage(pic, fx, fy, s, s, X, Y, s, s); return; }
    scratch ||= Object.assign(document.createElement('canvas'), { width: s, height: s });
    const c = scratch.getContext('2d');
    c.globalCompositeOperation = 'copy'; c.drawImage(maskOf(img, sx, sy, s), 0, 0);
    c.globalCompositeOperation = 'source-in'; c.drawImage(pic, fx, fy, s, s, 0, 0, s, s);
    g.drawImage(scratch, X, Y);
  };
}
