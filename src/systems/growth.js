// What grows on a map's tree tiles, standing among everyone (275 on the island, 281 everywhere outdoors): a jungle on maps
// with `palms` (render/jungle.js), else the map's woods (render/woods.js, data/woods.js). The plants of a row are drawn
// once into one long picture and copied after, so a screen of trees costs a copy or two a row, its tops leaning in the
// wind. A plant by itself, and each of the island's old stones (data/isle.js DECOR), is sorted alone and turns
// see-through over a farmer, a creature or forage behind it. Drawn only, nothing saved.
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { addEntities } from '../core/registry.js';
import { MAPS } from '../data/maps.js';
import { TILE } from '../data/tiles.js';
import { DECOR, DECOR_WIDE } from '../data/isle.js';
import { over, addBehind } from '../render/seeThrough.js';
import { ISLE_SHEET, WOODS_SHEET } from '../data/sprites.js';
import { lone, growthOf } from '../render/jungle.js';
import { drawGrowth, drawDecor, ISLE_FRAMES, DECOR_ART } from '../render/isle.js';
import { drawTree, loneTree, treeAt } from '../render/woods.js';
import { hedgeAt, hedgeRow, hedgeSize } from '../render/hedges.js';
import { coveredTiles } from '../render/buildings.js';
import { ready } from '../render/sheets.js';
import { visible, views } from '../render/views.js';
import { lean } from './wind.js';
import { shiftOf } from '../render/sway.js';
import { memoGrid } from '../core/tilekey.js';
import { eldersOf } from '../render/elders.js';
import { slimes, monstersOn } from './monsters.js';
import { AREA } from './forage.js';
import { today } from '../core/time.js';
import { seasonIn } from '../data/weather.js';

const TALL = 50, CUT = 36;   // a row's picture: how high over its tiles' top edge it starts, and where the part that leans ends
// What grows on a map, kept until its grid changes: { rows: Map(row -> its columns), single: [[x, y]], strips, hedges: rows (342) }.
export const growthOn = (mapId) => memoGrid(mapId, 'growth', () => {
  const map = MAPS[mapId], rows = new Map(), single = [], strips = new Map(), hedges = new Map();
  if (map && !map.base && !map.plan) {
    const elders = eldersOf(mapId).on, under = new Set((map.objects || []).flatMap(coveredTiles)), alone = map.palms ? lone : (m, x, y) => loneTree(m, mapId, x, y);
    map.grid.forEach((row, y) => [...row].forEach((t, x) => {
      if (hedgeAt(map, mapId, x, y)) { hedges.set(y, [...(hedges.get(y) || []), x]); return; }
      if (t !== TILE.tree || elders.has(`${x},${y}`) || under.has(`${x},${y}`)) return;   // a great tree or a building stands there instead
      if (alone(map, x, y)) single.push([x, y]); else rows.set(y, [...(rows.get(y) || []), x]);
    }));
  }
  return { rows, single, strips, hedges, clipped: new Map() };
});
// Every other plant first, so neighbours overlap both ways and no edge repeats along the row.
function strip(mapId, y) {
  const map = MAPS[mapId], { rows, strips } = growthOn(mapId), season = seasonIn(mapId, today().season), art = map.palms ? ready(ISLE_SHEET.sheet) : ready(WOODS_SHEET.sheet) && season;
  let s = strips.get(y);
  if (s?.art === art) return s;
  const xs = rows.get(y), x0 = Math.min(...xs) * T - T, w = Math.max(...xs) * T + 2 * T - x0;
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: TALL + T + 2 }), c = cv.getContext('2d');
  c.translate(-x0, TALL - y * T);
  for (const odd of [1, 0]) for (const x of xs) if (((x * 5 + y * 3) % 7 & 1) === odd) map.palms ? drawGrowth(c, map, x, y) : drawTree(c, map, mapId, x, y, season);
  s = { cv, x0, art }; strips.set(y, s);
  return s;
}
// 342: a row of hedges, drawn once a season. Clipped, they do not lean in the wind.
function clippedRow(mapId, y, season) {
  const { hedges, clipped } = growthOn(mapId);
  let s = clipped.get(y);
  if (s?.season !== season) clipped.set(y, (s = { season, ...hedgeRow(MAPS[mapId], mapId, y, hedges.get(y), season) }));
  return s;
}
const TREE_SIZE = { low: [26, 24], lone: [34, 46] };   // px a lone tree can hide somebody in, across and tall
const near = (v, x, y, m = 4) => x * T > v.x - m * T && x * T < v.x + v.w + m * T && y * T > v.y - T && y * T < v.y + v.h + m * T;
// Everyone and everything on the ground that a plant must not hide on the map being drawn: farmers, creatures, forage.
addBehind(() => [...views().filter((v) => v.map === mapNow()).map((v) => v.farmer), ...(monstersOn() === mapNow() ? slimes : []),
  ...(mapNow() === AREA ? G.S.forage || [] : []).map((f) => ({ x: f.x * T + 8, y: f.y * T + 12 }))]);
addEntities(() => {
  const id = mapNow(), map = MAPS[id];
  if (!G.S || !map || map.base || map.plan) return [];
  const v = visible(), { rows, single, hedges } = growthOn(id), season = seasonIn(id, today().season), out = [];
  for (const y of rows.keys()) {
    if (y * T + T < v.y || y * T - TALL > v.y + v.h) continue;
    out.push({ y: y * T + 13, draw: (c) => {
      const { cv, x0 } = strip(id, y), sway = shiftOf(lean(v.x + v.w / 2 + y * 23), 1), a = Math.max(0, v.x - x0 - 2), w = Math.min(cv.width - a, v.w + 4);
      if (w <= 0) return;
      if (!sway) { c.drawImage(cv, a, 0, w, cv.height, x0 + a, y * T - TALL, w, cv.height); return; }
      c.drawImage(cv, a, CUT, w, cv.height - CUT, x0 + a, y * T - TALL + CUT, w, cv.height - CUT);
      c.drawImage(cv, a, 0, w, CUT, x0 + a + sway, y * T - TALL, w, CUT);
    } });
  }
  for (const y of hedges.keys()) {
    if (y * T + T < v.y || y * T - hedgeSize(id).lift > v.y + v.h) continue;
    out.push({ y: y * T + 12, draw: (c) => { const s = clippedRow(id, y, season); c.drawImage(s.cv, s.x, s.y); } });
  }
  for (const [x, y] of single) if (near(v, x, y)) {
    if (!map.palms) {   // its shadow is its tile's (data/casters.js)
      const X = x * T + 8, [w, h] = TREE_SIZE[treeAt(map, id, x, y).size], foot = y * T + 14;
      out.push({ y: foot, draw: (c) => over(c, X - w / 2, X + w / 2, foot, h, () => drawTree(c, map, id, x, y, season, shiftOf(lean(X), h > 34 ? 2 : 1))) });
      continue;
    }
    const { w, h } = ISLE_FRAMES[growthOf(map, x, y).name], X = x * T + 8, foot = y * T + 14;
    out.push({ y: foot, shadow: { x: X, y: foot, w: w * 0.55, h: h * 0.6, a: 1 }, draw: (c) => over(c, X - w / 2, X + w / 2, foot, h, () => drawGrowth(c, map, x, y, shiftOf(lean(X), h > 34 ? 2 : 1))) });
  }
  for (const [k, x, y] of DECOR[id] || []) if (near(v, x, y)) {
    const w = DECOR_WIDE[k] * T, h = DECOR_ART[k][0], flat = k.startsWith('trench');
    out.push({ y: y * T + (flat ? -T : 13), shadow: flat ? undefined : { x: x * T + w / 2, y: y * T + 14, w: w - 4, h: h * 0.7, a: 1 }, draw: (c) => (flat || h < 30 ? drawDecor(c, k, x, y) : over(c, x * T, x * T + w, y * T + 14, h, () => drawDecor(c, k, x, y))) });
  }
  return out;
});
