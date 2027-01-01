// Grass tufts and clotheslines (v103): open grass away from the farm grows tufts that bend in the wind, and
// washing on a few lines flaps (data/atmosphere.js CLOTHESLINES). Drawn only, never saved.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on } from '../core/events.js';
import { addLayer, addEntities } from '../core/registry.js';
import { today } from '../core/time.js';
import { MAPS, SOLID } from '../data/maps.js';
import { PAL } from '../data/seasons.js';
import { WIND, CLOTHESLINES, RUSTLE } from '../data/atmosphere.js';
import { r } from '../render/pixel.js';
import { rng } from '../core/random.js';
import { stamped } from '../render/stamp.js';
import { WASH, drawWash, drawWashLine } from '../render/street.js';
import { lean } from './wind.js';
import { shiftOf } from '../render/sway.js';
import { outfitPal } from './clothing.js';
import { addRustle, rustleOf } from './rustle.js';
import { washingOut } from './villageWeather.js';
import { TILE } from '../data/tiles.js';
import { inSight } from '../render/views.js';
import { seasonIn } from '../data/weather.js';   // 271

// ---- Grass tufts on open grass away from the farm (its own grass patches sway in systems/clearing.js) ----
// Kept per map (each farmer's map can rustle): map -> { list, at: Set of "x,y" }.
const tufts = new Map();
on('world:changed', (ids) => { if (ids == null) tufts.clear(); else for (const id of [].concat(ids)) tufts.delete(id); });
on('tiles:changed', ({ map }) => tufts.delete(map));   // v381: a clump cut to grass grows a tuft
export function tuftsOn(key) {
  if (tufts.has(key)) return tufts.get(key);
  const map = MAPS[key], R = rng(map ? map.salt * 13 + 5 : 0), list = [];
  // v181: none on sand or stone ground (the desert, dig site, beach and quarry)
  if (map && key !== 'farm' && !map.base && !map.ground) map.grid.forEach((row, y) => [...row].forEach((t, x) => {
    const below = map.grid[y + 1]?.[x];
    if (t === TILE.grass && (!SOLID.has(below) || below === TILE.tree) && R() < WIND.tufts / 100) list.push({ x, y, ox: 2 + ((R() * 9) | 0), oy: 6 + ((R() * 7) | 0) });
  }));
  const out = { list, at: new Set(list.map((f) => `${f.x},${f.y}`)) };
  tufts.set(key, out);
  return out;
}
// Walking into a tuft rustles it (systems/rustle.js); none stand in winter.
addRustle((mapId, x, y) => seasonIn(mapId, today().season) !== 'Winter' && tuftsOn(mapId).at.has(`${x},${y}`));
addLayer(5, (c) => {
  const { list } = tuftsOn(mapNow()), season = seasonIn(mapNow(), today().season);
  if (!list.length || season === 'Winter') return;
  const p = PAL[season];
  for (const f of list) {
    if (!inSight(f.x * T - T, f.y * T - T, f.x * T + 2 * T, f.y * T + 2 * T)) continue;
    const X = f.x * T + f.ox, Y = f.y * T + f.oy, push = rustleOf(mapNow(), f.x, f.y);
    const s = push ? shiftOf(push.lean, RUSTLE.tuft) * push.dir : shiftOf(lean(X), 1);   // stepped into: pushed aside, else the wind
    stamped(c, `tuft|${p.gd}|${p.gl}|${s}`, X - 3, Y - 5, 11, 5, (g, x, y) => {
      for (const [dx, hgt] of [[0, 4], [2, 5], [4, 4]]) { r(g, x + 3 + dx, y + 3, 1, 2, p.gd); r(g, x + 3 + dx + s, y + 5 - hgt, 1, hgt - 2, p.gl); }
    });
  }
});

// ---- Clotheslines: two posts, a sagging line, washing whose hems flap ----
function washOf(line) {
  if (line.wash !== 'player') return line.wash;
  const pal = outfitPal(G.S.profile, me().outfit);
  return [['shirt', pal.shirt], ['trousers', pal.pants], ['sock', '#d8d8d0']];
}
const standing = (line) => mapNow() !== 'farm' || [0, line.w].every((d) => MAPS.farm.grid[line.y][line.x + d] === TILE.grass
  && !G.S.placed?.[`${line.x + d},${line.y}`] && !G.S.soil?.[`${line.x + d},${line.y}`] && !G.S.debris?.[`${line.x + d},${line.y}`]);
function drawLine(c, line) {
  const X0 = line.x * T + 7, X1 = (line.x + line.w) * T + 7, Y = line.y * T;
  const span = X1 - X0, sag = (i) => Math.round(Math.sin((i / span) * Math.PI) * 2);
  drawWashLine(c, X0, Y, span, sag, seasonIn(mapNow(), today().season) === 'Winter');   // the posts and the rope
  if (!washingOut(G.S.weather, G.S.time)) { for (let i = 6; i < span - 3; i += 7) r(c, X0 + i, Y - 5 + sag(i), 1, 3, '#c0a070'); return; }   // 134j: in for the rain and the night: pegs left on the line
  const wash = washOf(line), free = span - 4 - wash.reduce((n, [k]) => n + WASH[k].w, 0), gap = free / (wash.length + 1);
  let at = 3 + gap;
  for (const [kind, col] of wash) {
    const w = WASH[kind].w, gx = X0 + Math.round(at);
    drawWash(c, kind, col, gx, Y - 3 + sag(at + w / 2), shiftOf(lean(gx), 2));
    at += w + gap;
  }
}
addEntities(() => (CLOTHESLINES[mapNow()] || []).filter(standing).map((line) => ({ y: (line.y + 1) * T - 2, draw: (c) => drawLine(c, line) })));
