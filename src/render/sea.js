// 233: the sea of a map with `sea` (Saltreach Beach, the island): its tiles smoothed into one bending shoreline and
// painted whole over the sand, with foam at the edge, pale shallows, deeper water farther out and a wet strip of sand.
// What is water to the rules is still the tiles: every tile stays wet or dry at its middle (tests/sea.test.mjs).
import { T } from '../core/constants.js';
import { drain } from '../core/slices.js';
import { MAPS, landKey } from '../data/maps.js';
import { PIER, SEA_ROCK, BOAT_TILE, SEA } from '../data/beach.js';
import { distanceSteps, smoothSteps } from './shore.js';
import { isPond } from './ponds.js';
import { TILE } from '../data/tiles.js';

const AFLOAT = new Set([PIER, SEA_ROCK, BOAT_TILE, TILE.parrotPerch, TILE.tideStone, TILE.tideStoneWet]);   // what stands in the sea, which runs on under it
export const isSea = (mapId, x, y) => { const t = MAPS[mapId].grid[y]?.[x]; return !!MAPS[mapId].sea && (AFLOAT.has(t) || (t === TILE.water && !isPond(mapId, x, y))); };

const seas = new Map();   // landKey -> its shape (which of its tiles are sea never changes)
// { w, h (px), land: px from each spot of sea to the shore (0 on land), sea: px from each spot of land to the water }
export const seaShape = (mapId) => seas.get(landKey(mapId)) || drain(shapeSteps(mapId));
function* shapeSteps(mapId) {   // 307: it may stop between its passes (core/slices.js)
  const key = landKey(mapId);
  if (seas.has(key)) return seas.get(key);
  const grid = MAPS[mapId].grid, rim = MAPS[mapId].laid ? 1 : 0, held = (v, n) => Math.max(rim, Math.min(n - 1 - rim, v)), w = grid[0].length * T, h = grid.length * T, tile = grid.map((row, y) => [...row].map((_, x) => isSea(mapId, held(x, grid[0].length), held(y, grid.length))));   // 336: the farm's runs on under its hedge
  const flat = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) flat[y * w + x] = tile[(y / T) | 0][(x / T) | 0] ? 1 : 0;
  yield;
  const m = yield* smoothSteps(flat, w, h);
  yield;
  const on = new Uint8Array(w * h), wet = (x, y) => on[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (tile[(y / T) | 0][(x / T) | 0] ? m[y * w + x] < 0.99 : m[y * w + x] > 0.01) on[y * w + x] = m[y * w + x] > 0.5 + Math.sin(x * 0.31 + y * 0.17) * 0.025 + Math.sin(x * 0.13 - y * 0.29) * 0.03 + Math.sin(x * 0.052 + y * 0.031 + 1) * 0.085 ? 1 : 0; else on[y * w + x] = flat[y * w + x];   // little bays and spits near the shore only
  yield;
  const land = yield* distanceSteps(w, h, (x, y) => !wet(x, y)), sea = yield* distanceSteps(w, h, wet);
  if (!seas.has(key)) seas.set(key, { w, h, land, sea });
  return seas.get(key);
}

// Runs [x, y, length] in px of the sea at least `from` px off the shore and less than `to`; open: not under what stands in it.
export function seaRuns(mapId, from, to = Infinity, open = false) {
  const { w, h, land } = seaShape(mapId), grid = MAPS[mapId].grid, out = [];
  for (let y = 0; y < h; y++) for (let x = 0, a = -1; x <= w; x++) {
    const d = x < w ? land[y * w + x] : 0, on = x < w && d >= from && d < to && !(open && AFLOAT.has(grid[(y / T) | 0][(x / T) | 0]));
    if (on && a < 0) a = x;
    if (!on && a >= 0) { out.push([a, y, x - a]); a = -1; }
  }
  return out;
}

const rgba = (s) => { const [a, b, c, d] = s.slice(5, -1).split(',').map(Number); return [a, b, c, Math.round(d * 255)]; };
const over = (px, i, [r, g, b, a]) => { const k = a / 255; px[i] += (r - px[i]) * k; px[i + 1] += (g - px[i + 1]) * k; px[i + 2] += (b - px[i + 2]) * k; };
const drawn = new Map();   // `${map}-${look}` -> the sea painted once
// water(ctx): paints the map's whole area as open water, in this season's look; sandy(x, y): whether the tile is sand.
export function* seaSteps(g, mapId, look, water, sandy) {
  const key = `${landKey(mapId)}-${look}`;
  if (!drawn.has(key)) {
    const { w, h, land, sea } = yield* shapeSteps(mapId), cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), c = cv.getContext('2d', { willReadFrequently: true });
    yield;
    water(c);
    yield;
    const img = c.getImageData(0, 0, w, h), px = img.data, bands = SEA.bands.map(([to, col]) => [to, col && rgba(col)]), wet = rgba(SEA.strand[0]), damp = rgba(SEA.strand[1]), foam = SEA.foam.map(rgba);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      if (!x && y % 8 === 7) yield;
      const wave = Math.sin(x * 0.11 + y * 0.05) * 1.6 + Math.sin(x * 0.043 - y * 0.09) * 2.4, o = i * 4, d = land[i];
      if (d > 0) {
        const e = d + wave * (1 + d / 40) * Math.min(1, d / 6) + ((x + y) % 2 ? 1.5 : -1.5), tint = bands.find(([to]) => e < to)[1];
        if (tint) over(px, o, tint);
        if (d <= 1) over(px, o, foam[0]); else if (d <= 2.5) over(px, o, foam[1]);
      } else {
        const e = sea[i] + wave, col = !sandy((x / T) | 0, (y / T) | 0) ? null : e < SEA.wet ? wet : e < SEA.wet + 5 && (x + y) % 2 ? damp : null;
        px.set(col || [0, 0, 0, 0], o);
      }
    }
    c.putImageData(img, 0, 0);
    drawn.set(key, cv);
  }
  g.drawImage(drawn.get(key), 0, 0);
}
