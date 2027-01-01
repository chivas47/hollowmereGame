// 271: every building outdoors, drawn from its own picture in art/buildings/ (art/README.md) and from nothing else: the
// sheets and what is measured from each drawing (its windows, chimney, clock, sails and water) are built from there by
// tools/sprites/building_sheet.py, so repainting one moves all of that with it.
import { BUILDINGS, BUILDING_MARKS } from '../data/buildings.js';
import { BUILDING_SHEETS } from '../data/sprites.js';
import { MAPS, SOLID } from '../data/maps.js';
import { PAL } from '../data/seasons.js';
import { T } from '../core/constants.js';
import { mapNow } from '../core/game.js';
import { addEntities } from '../core/registry.js';
import { today } from '../core/time.js';
import { seasonIn } from '../data/weather.js';   // 274
import { ready, sheet } from './sheets.js';
import { tileOfKey } from '../core/tilekey.js';
import { perView } from './views.js';

// Drawn in code, as it is never still: Rook's boat, afloat (systems/shore.js).
const MOVING = new Set(['boat']);

// v88: the name of a building's picture, art/buildings/<key>.png: its art and whatever changes how it looks
// (look, 303: the same building in another's hands, set by the system that knows: systems/wing.js).
export const buildingKey = (o) => [o.art, o.kind, o.look, o.site, o.w && o.h ? `${o.w}x${o.h}` : null].filter(Boolean).join('.');
// What is measured from its drawing (data/buildings.js), in px from its first tile.
const NONE = {};
export const marksOf = (o) => BUILDING_MARKS[buildingKey(o)] || NONE;

function paint(g, name, o) {   // until the sheet arrives there is nothing to draw: the ground is painted again when it does (render/renderer.js)
  const b = BUILDINGS[buildingKey(o)];
  if (!b || !ready(name)) return;
  const [sx, sy, w, h, dx, dy] = b;
  g.drawImage(sheet(name).img, sx, sy, w, h, o.x * T + dx, o.y * T + dy, w, h);
}
// 430: a building's picture by itself, for a shop's row; null until its sheet has loaded.
export function buildingPicture(key) {
  const b = BUILDINGS[key]; if (!b || !ready(BUILDING_SHEETS.summer)) return null;
  const [sx, sy, w, h] = b, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  cv.getContext('2d').drawImage(sheet(BUILDING_SHEETS.summer).img, sx, sy, w, h, 0, 0, w, h);
  return cv;
}
export const drawBuilding = (g, p, o) => { if (!MOVING.has(o.art)) paint(g, p.snow ? BUILDING_SHEETS.winter : BUILDING_SHEETS.summer, o); };
// Its lit windows, as painted, over the dark (systems/nightlights.js).
export const drawLit = (g, o) => paint(g, BUILDING_SHEETS.night, o);

// v226: the tiles a building's picture covers whole ("x,y"). A tree on one of them is not drawn: tree crowns are a layer
// over the buildings (render/renderer.js), so the border tree behind the Hollow's mouth in the Wilds hid its top.
export function coveredTiles(o) {
  const b = BUILDINGS[buildingKey(o)];
  if (!b) return [];
  const [, , w, h, dx, dy] = b, x0 = o.x * T + dx, y0 = o.y * T + dy, out = [];
  for (let ty = Math.ceil(y0 / T); (ty + 1) * T <= y0 + h; ty++) for (let tx = Math.ceil(x0 / T); (tx + 1) * T <= x0 + w; tx++) out.push(`${tx},${ty}`);
  return out;
}

// 171: a building in the world, not only in the ground. Its picture is painted into the map's background, under
// everyone, so a farmer walking behind a shop stood on its roof. Each building is also sorted with the people by the
// foot of its walls (the bottom of its solid tiles): whoever stands behind it is drawn first and its roof over them.
// null: nothing of it is solid (a picture with no footprint), so nobody can be behind it.
const under = new WeakMap();   // 307: a building -> { key, x, y, tiles }: asked every frame, and it stands still
function tilesUnder(o) {
  const key = buildingKey(o);
  let u = under.get(o);
  if (!u || u.key !== key || u.x !== o.x || u.y !== o.y) under.set(o, (u = { key, x: o.x, y: o.y, tiles: coveredTiles(o).map(tileOfKey) }));
  return u.tiles;
}
// 364: once a view: a dozen systems draw on buildings (onBuilding), and each asks where it stands.
const bases = perView(() => new Map());
export function buildingBase(o, grid) {
  const known = bases();
  if (!known.has(o)) known.set(o, footOf(o, grid));
  return known.get(o);
}
function footOf(o, grid) {
  let foot = -1;
  for (const [x, y] of tilesUnder(o)) { if (SOLID.has(grid[y]?.[x]) && y > foot) foot = y; }
  return foot < 0 ? null : (foot + 1) * T;
}
const outdoors = () => { const map = MAPS[mapNow()]; return map?.objects?.length && !map.base && !map.plan ? map : null; };   // rooms have no roofs to pass behind
addEntities(() => {
  const map = outdoors();
  if (!map) return [];
  const season = seasonIn(mapNow(), today().season), p = { ...PAL[season], season, grid: map.grid };   // 274: a warm map never leaves summer
  return map.objects.flatMap((o) => {
    const y = buildingBase(o, map.grid);
    return y === null ? [] : [{ y, draw: (g) => drawBuilding(g, p, o) }];
  });
});

// Whatever is drawn on a building (sails, water, fish, shutters, bunting) goes through here: just over the building and
// under whoever stands in front of it. A layer below 50 would be painted over by the building itself.
// which(o): the ones it is on now. draw(c, o, X, Y): the building and the corner of its first tile in px.
export const onBuilding = (which, draw) => addEntities(() => {
  const map = outdoors();
  return map ? map.objects.filter(which).map((o) => ({ y: (buildingBase(o, map.grid) ?? o.y * T) + 0.1, draw: (c) => draw(c, o, o.x * T, o.y * T) })) : [];
});
