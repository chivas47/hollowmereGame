// 275: the island's jungle and its old stones, standing among everyone (maps with `palms`, data/maps.js). The plants of a
// row (render/jungle.js growthOf) are drawn once into one long picture and copied after, so a screen of jungle costs a
// copy or two a row, its tops leaning in the wind. A plant by itself, and each old stone (data/isle.js DECOR), is sorted
// alone, casts its own shadow, and turns see-through over a farmer behind it. Drawn only, nothing saved.
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { addEntities } from '../core/registry.js';
import { MAPS } from '../data/maps.js';
import { TILE } from '../data/tiles.js';
import { DECOR, DECOR_WIDE } from '../data/isle.js';
import { SEE_THROUGH } from '../data/caveHeight.js';
import { ISLE_SHEET } from '../data/sprites.js';
import { lone, growthOf } from '../render/jungle.js';
import { drawGrowth, drawDecor, ISLE_FRAMES, DECOR_ART } from '../render/isle.js';
import { ready } from '../render/sheets.js';
import { visible, views } from '../render/views.js';
import { lean, shiftOf } from './wind.js';
import { memoGrid } from './lighting.js';
import { eldersOf } from './elders.js';

const TALL = 50, CUT = 36;   // a row's picture: how high over its tiles' top edge it starts, and where the part that leans ends
// What grows on a map, kept until its grid changes: { rows: Map(row -> its columns), single: [[x, y]], strips }.
export const jungleOf = (mapId) => memoGrid(mapId, 'jungle', () => {
  const map = MAPS[mapId], rows = new Map(), single = [], strips = new Map();
  if (map?.palms) {
    const elders = eldersOf(mapId).on;
    map.grid.forEach((row, y) => [...row].forEach((t, x) => {
      if (t !== TILE.tree || elders.has(`${x},${y}`)) return;
      if (lone(map, x, y)) single.push([x, y]); else rows.set(y, [...(rows.get(y) || []), x]);
    }));
  }
  return { rows, single, strips };
});
// Every other plant first, so neighbours overlap both ways and no edge repeats along the row.
function strip(mapId, y) {
  const { rows, strips } = jungleOf(mapId), art = ready(ISLE_SHEET.sheet);
  let s = strips.get(y);
  if (s?.art === art) return s;
  const map = MAPS[mapId], xs = rows.get(y), x0 = Math.min(...xs) * T - T, w = Math.max(...xs) * T + 2 * T - x0;
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: TALL + T + 2 }), c = cv.getContext('2d');
  c.translate(-x0, TALL - y * T);
  for (const odd of [1, 0]) for (const x of xs) if (((x * 5 + y * 3) % 7 & 1) === odd) drawGrowth(c, map, x, y);
  s = { cv, x0, art }; strips.set(y, s);
  return s;
}
const near = (v, x, y, m = 4) => x * T > v.x - m * T && x * T < v.x + v.w + m * T && y * T > v.y - T && y * T < v.y + v.h + m * T;
// Draws it see-through when a farmer stands behind it: x0..x1 its sides, foot its lowest row, tall its height.
function over(c, x0, x1, foot, tall, draw) {
  const hid = views().some(({ map, farmer: f }) => map === mapNow() && f.x > x0 && f.x < x1 && f.y < foot - 2 && f.y > foot - tall);
  c.save(); if (hid) c.globalAlpha *= SEE_THROUGH; draw(); c.restore();
}
addEntities(() => {
  const id = mapNow(), map = MAPS[id];
  if (!G.S || !map?.palms) return [];
  const v = visible(), { rows, single } = jungleOf(id), out = [];
  for (const y of rows.keys()) {
    if (y * T + T < v.y || y * T - TALL > v.y + v.h) continue;
    out.push({ y: y * T + 13, draw: (c) => {
      const { cv, x0 } = strip(id, y), sway = shiftOf(lean(v.x + v.w / 2 + y * 23), 1), a = Math.max(0, v.x - x0 - 2), w = Math.min(cv.width - a, v.w + 4);
      if (w <= 0) return;
      c.drawImage(cv, a, CUT, w, cv.height - CUT, x0 + a, y * T - TALL + CUT, w, cv.height - CUT);
      c.drawImage(cv, a, 0, w, CUT, x0 + a + sway, y * T - TALL, w, CUT);
    } });
  }
  for (const [x, y] of single) if (near(v, x, y)) {
    const { w, h } = ISLE_FRAMES[growthOf(map, x, y).name], X = x * T + 8, foot = y * T + 14;
    out.push({ y: foot, shadow: { x: X, y: foot, w: w * 0.55, h: h * 0.6, a: 1 }, draw: (c) => over(c, X - w / 2, X + w / 2, foot, h, () => drawGrowth(c, map, x, y, shiftOf(lean(X), h > 34 ? 2 : 1))) });
  }
  for (const [k, x, y] of DECOR[id] || []) if (near(v, x, y)) {
    const w = DECOR_WIDE[k] * T, h = DECOR_ART[k][0], flat = k.startsWith('trench');
    out.push({ y: y * T + (flat ? -T : 13), shadow: flat ? undefined : { x: x * T + w / 2, y: y * T + 14, w: w - 4, h: h * 0.7, a: 1 }, draw: (c) => (flat || h < 30 ? drawDecor(c, k, x, y) : over(c, x * T, x * T + w, y * T + 14, h, () => drawDecor(c, k, x, y))) });
  }
  return out;
});
