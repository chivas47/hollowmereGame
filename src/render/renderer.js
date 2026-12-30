// Composes a frame: cached background, ground layers, facing outline, y-sorted entities, then the
// layers above them (the light pass among them, at data/lighting.js LIGHT_Z: systems/lighting.js).
import { light } from '../core/pace.js';
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { on } from '../core/events.js';
import { drawLayers, collectEntities, drawEntities, arrivalSteps } from '../core/registry.js';
import { today } from '../core/time.js';
import { MAPS, sizeOf } from '../data/maps.js';
import { PAL, DRY_TREES, PALM_TREES } from '../data/seasons.js';
import { drawQuarryWall } from './quarryWall.js';
import { drain, slice, whenIdle } from '../core/slices.js';
import { drawGrass, drawPath, drawWater, drawRock, drawCaveFloor, drawGreenhouseFloor, drawGlassWall, drawQuarry, drawSand, drawBowl, drawRavine, drawBridge, drawBrokenBridge, drawTerrain, terrainSteps, drawFlowers, drawProp, HOUSE_ART, CAVE_ART, PROP_ART, PROP_GROUND } from './tiles.js';
import { drawBuilding, coveredTiles } from './buildings.js';
import { facingOf, tileAt } from '../systems/world.js';
import { slotKind } from '../data/hotbar.js';
import { REACH } from '../data/reach.js';
import { TERRAIN_SHEET, CAVE_SHEET } from '../data/sprites.js';
import { drawCaveDecor, drawFloorPatch, drawWallFace, hasTallRock } from './caveDecor.js';   // roadmap 161 (166: drawFloorPatch)
import { PIECE } from '../data/setPieces.js';
import { moodOf, rockLook } from '../data/caveMood.js';
import { FLOORS } from '../data/quarryFloor.js';   // 315
import { floorPatches } from './floorPatch.js';   // 317
import { drawNiches } from './crypts.js';   // 204
import { ROCKS } from '../data/minerals.js';
import { drawHomeTile } from './interiors.js';
import { ready, sheet, onSheet, missingWhile } from './sheets.js';
import { addLayer } from '../core/registry.js';
import { views, visible } from './views.js';
import { rehearse } from './rehearse.js';
import { drawCover, drawPaving } from './scenery.js';
import { drawRails } from './rails.js';
import { SHORE_ART } from './shore.js';
import { strandSteps } from './strand.js';   // 337
import { pathSteps, underPath } from './paths.js';   // 341
import { seaSteps } from './sea.js';   // 210, 233
import { pondSteps, isPond } from './ponds.js';   // 227
import { drawRidges, sandGround } from './dunesLand.js';
import { roomFloor, roomWall } from './sunVault.js';   // 273
import { pictured, drawRoomPicture } from './roomPictures.js';   // 304
import { paintPools } from '../systems/castshadows.js';
import { eldersOf } from '../systems/elders.js';   // 206
import { groundAt } from './ground.js';   // 304
import { drawWoodFloor, loneTree } from './woods.js';   // 281
import { hedgeAt } from './hedges.js';   // 342
import { drawJungleFloor, drawGround } from './isle.js';   // 271
import { lone } from './jungle.js';
import { TILE } from '../data/tiles.js';
import { seasonIn } from '../data/weather.js';   // 271

// v297: drawn backgrounds by map and season, most recently used last (a Map keeps insertion order). Their canvases
// hold at most BUDGET pixels (4 bytes each: about 48 MB, room for most of the world); past that the least recently
// used goes.
const BUDGET = 12e6;
const cache = new Map();
let used = 0;
const forget = (key) => { used -= cache.get(key).px; cache.delete(key); };
const drop = () => { cache.clear(); used = 0; queue.length = 0; job = null; };
on('season:changed', () => { drop(); ahead(); });
on('game:reset', drop);
// v298: a change that names its map(s) (world:changed 'mine', or a list) redraws only those; one that names none,
// every map. Breaking a rock in the mine no longer throws away the village.
on('world:changed', (ids) => {
  if (ids == null) drop();
  else { const gone = new Set([].concat(ids)); for (const [key, e] of cache) if (gone.has(e.map)) forget(key); if (gone.has(job?.map)) job = null; }
  ahead();
});
// v85: redraw a background once a sheet it lacked arrives (ground, cave, wallpaper, floors); v297: only those
// backgrounds, so a sheet arriving no longer sends every visited map back to be drawn again.
onSheet((name) => { let gone = !!job?.missing.has(name); if (gone) job = null; for (const [key, e] of cache) if (e.missing.has(name)) { forget(key); gone = true; } if (gone) ahead(); });

const TILE_ART = { [TILE.petBowl]: drawBowl, [TILE.water]: drawWater, [TILE.rock]: drawRock, [TILE.glassWall]: drawGlassWall, [TILE.ravine]: drawRavine, [TILE.brokenBridge]: drawBrokenBridge, [TILE.mendedBridge]: drawBridge, ...SHORE_ART, ...CAVE_ART };   // 77q: the quarry ravine and bridge

// 341: what a path leads to, and runs on under: planks, bridges, doorways. Else its end would draw in short of them.
const LED_TO = new Set(['pier', 'footbridge', 'islandBridge', 'brokenBridge', 'mendedBridge', 'mineEntrance', 'pilotGate', 'cottage', 'smithy', 'casino', 'oasis', 'desertTrader'].map((k) => TILE[k]));
const STRAND = {   // 337: the grass at a beach's edge: its lip, its blades and their tips, and the shade it throws on the sand; 341: on a path too (bank: rgba, worn: how dark the path's rim), where the season's is its own
  Spring: { lip: '#4a7638', blade: '#5e8d45', tip: '#86b964', shade: '#cdb27c' },
  Summer: { lip: '#4d742f', blade: '#618a3a', tip: '#93be58', shade: '#cdb27c' },
  Autumn: { lip: '#675f30', blade: '#7d743b', tip: '#b5a45a', shade: '#cdb27c' },
  Winter: { lip: '#a9b7be', blade: '#8a7a52', tip: '#c8b88a', shade: '#cbc5b2', bare: true, bank: [84, 98, 116, 48], worn: 0.9 },
};
const GROUND_ART = { grass: drawGrass, path: (g, x, y, p) => drawPath(g, x, y, p), sand: (g, x, y, p) => drawSand(g, x, y, p), quarry: (g, x, y, p) => drawQuarry(g, x, y, p), water: (g, x, y, p) => drawWater(g, x, y, p) };   // render/ground.js, until the terrain sheet has loaded

function* renderBackground(mapId, season) {
  const { w: MW, h: MH } = sizeOf(mapId);   // v156: the map's own size (larger than the screen behind a camera)
  const c = document.createElement('canvas'); c.width = MW * T; c.height = MH * T;
  yield* paint(c.getContext('2d'), mapId, season, null);
  return { bg: c, elders: eldersOf(mapId).key, lands: landsOf(mapId) };
}

// v381: paints a map's background onto g, the whole map (area null) or, for a patch (below), area.ring (the tiles
// painted again, under a clip) and area.more (those and the tiles round them, whose art may reach over their edges).
// In order: the ground, cover, every tile's art, the buildings.
// 307: a generator that may stop every few tiles (core/slices.js): the maps next to yours are painted a few ms at a time.
function* paint(g, mapId, season, area) {
  const { w: MW, h: MH } = sizeOf(mapId), map = MAPS[mapId];
  let tiles = area?.more;
  if (!tiles) { tiles = []; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) tiles.push([x, y]); }
  if (pictured(mapId)) { drawRoomPicture(g, mapId); paintPools(g, mapId, area ? tiles : null); (map.objects || []).forEach((o) => drawBuilding(g, { ...PAL[season], season }, o)); return; }   // 304: one whole picture
  let n = 0;
  const pause = () => ++n % 24 === 0;
  const { p, sheetGround } = yield* paintGround(g, mapId, season, area ? tiles : null);
  for (const [x, y] of tiles) {
    if (pause()) yield;
    const t = map.grid[y][x];
    if (map.plan || map.base === 'house') { drawHomeTile(g, x, y, map); continue; }   // v97: a cottage's own rooms (v98: or a building's; 313: the farmhouse's too)
    if (sheetGround) continue;
    if (map.base === 'cave') drawCaveFloor(g, x, y, p);
    else if (map.base === 'greenhouse') { if (t !== TILE.exit) drawGreenhouseFloor(g, x, y, t); }
    else GROUND_ART[groundAt(map, x, y, mapId)](g, x, y, p, map.salt);
  }
  if (map.strand && sheetGround) {   // 337: the grass ends in a bending edge on its beach
    yield* strandSteps(g, mapId, season, landOf(map, mapId), (c, k, some) => drawTerrain(c, sheet(TERRAIN_SHEET.sheet(season)).img, TERRAIN_SHEET, () => k, k, MW, MH, null, some), STRAND[season] || STRAND.Summer);
    yield;
  }
  if (!map.base && !map.plan && !map.floor && sheetGround) {   // 341: the paths, over the ground they run through (a floor in one picture has its own ways)
    const way = (x, y) => groundAt(map, Math.max(0, Math.min(MW - 1, x)), Math.max(0, Math.min(MH - 1, y)), mapId) === 'path';
    const isPath = (x, y) => way(x, y) || (LED_TO.has(map.grid[y]?.[x]) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => way(x + a, y + b)));
    yield* pathSteps(g, sheet(TERRAIN_SHEET.sheet(season)).img, TERRAIN_SHEET, tiles, isPath, landOf(map, mapId), STRAND[season] || STRAND.Summer, map.trail);
    yield;
  }
  if (map.sea) yield* seaSteps(g, mapId, `${season}${sheetGround ? '' : '-code'}`,   // 210, 233: the sea, its bending shore, the sand wet at its edge
    (c) => { if (sheetGround) drawTerrain(c, sheet(TERRAIN_SHEET.sheet(season)).img, TERRAIN_SHEET, () => 'water', 'water', MW, MH); else for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) drawWater(c, x, y, p); },
    (x, y) => groundAt(map, x, y, mapId) === 'sand');
  if (map.ponds) yield* pondSteps(g, mapId, season);   // 227
  drawRails(g, mapId, p, MW, area ? tiles : null);   // 220
  if (!map.base && !map.plan) drawPaving(g, mapId, p, area ? tiles : null);   // 205: the town's cobbles
  if (map.palms) for (const [x, y] of tiles) drawGround(g, mapId, map, x, y);   // 275: the landing's old garden, grass over the beach's edge
  yield;
  if (!map.base && !map.plan) drawCover(g, mapId, p, season, area ? tiles : null);   // v195: flowers, ferns, pebbles, shells (render/scenery.js)
  yield;
  const ridges = !!map.land && drawRidges(g, mapId);   // 273: the Dunes' ridges, cut whole
  paintPools(g, mapId, area ? tiles : null);   // roadmap 179: the pools under its trees, rocks and set-pieces, under their art
  const under = underBuildings(map), elders = eldersOf(mapId).on;
  yield;
  for (const [x, y] of tiles) {
    if (pause()) yield;
    if (map.base === 'house') { const ha = HOUSE_ART[map.grid[y][x]]; if (ha) ha(g, x, y, map.grid); continue; }
    const t = map.grid[y][x], art = TILE_ART[t];
    if (map.base === 'cave' && t === TILE.lairPiece && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => map.grid[y + dy]?.[x + dx] === TILE.ice)) { TILE_ART[TILE.ice](g, x, y, p); continue; }   // 263: a pillar standing in a sheet of ice
    if (map.base === 'cave' && (t === PIECE || t === TILE.lairPiece || t === TILE.lairPlate)) { if (map.theme) drawFloorPatch(g, x, y, map.theme); continue; }   // roadmap 167: its band's floor under a set-piece, which stands among everyone (190: systems/caveHeight.js); 263: and under a lair's (systems/lairs.js)
    if (map.base === 'cave' && t === TILE.caveFloor) { if (map.theme) drawCaveDecor(g, x, y, map.theme, map.grid[y - 1]?.[x]); continue; }   // roadmap 161: each band's own floor litter and hangings
    if (map.base === 'cave' && map.theme && ROCKS[t]) drawFloorPatch(g, x, y, map.theme);   // roadmap 166: the floor's patch runs on under a rock
    if (ROCKS[t] && hasTallRock(rockLook(map, season))) continue;   // roadmap 190: a band's rocks stand among everyone (systems/caveHeight.js)
    if (map.base === 'cave' && caveWall(map, x, y)) { if (!sheetGround) art(g, x, y, p); if (!roomWall(g, map.theme, x, y, (a, b) => caveWall(map, a, b))) drawWallFace(g, x, y, moodOf(map.theme)?.rock?.base || PLAIN_STONE, (a, b) => caveWall(map, a, b), !!moodOf(map.theme)?.rock?.shapes?.includes('slab')); if (map.theme === 'catacomb') drawNiches(g, x, y, (a, b) => map.grid[b]?.[a]); if (t === TILE.caveWall) continue; }   // roadmap 190: walls rise over the floor; 204: the dead in them
    if (map.walled && t === TILE.rock) { drawQuarryWall(g, x, y, p, MW, MH); continue; }   // 235: the quarry's rock
    if (ridges && t === TILE.sandstone) continue;
    if (t === TILE.water && isPond(mapId, x, y)) continue;   // 227: drawn whole, above
    if (sheetGround && PROP_ART[t]) drawProp(g, t, x, y, p);   // v89: the prop alone, its ground is in the tile set
    else if (t === TILE.tree) {   // 281: what grows on it stands among everyone (systems/growth.js, 206: elders.js); here only the ground of a wood
      if (elders.has(`${x},${y}`) && !map.palms) continue;
      if (map.palms) { if (!lone(map, x, y) && groundAt(map, x, y, mapId) === 'grass') drawJungleFloor(g, map, x, y); }
      else if (!under.has(`${x},${y}`) && !map.base && groundAt(map, x, y, mapId) === 'grass' && (hedgeAt(map, mapId, x, y) || !loneTree(map, mapId, x, y))) drawWoodFloor(g, map, x, y, season);
    }
    else if (art && !(sheetGround && (map.base === 'cave' ? t === TILE.caveWall : t === TILE.water && !map.pool))) art(g, x, y, p);   // v85: outdoor water (v87: cave walls) are in the tile set
  }
  (map.objects || []).forEach((o) => drawBuilding(g, p, o));   // v88: from the building sheets (a patch's clip keeps the rest)
}
const underBuildings = (map) => new Set((map.objects || []).flatMap(coveredTiles));   // v226: no wood floor under a building's picture

// Roadmap 190: whether a cave's tile is rock wall (a door or a ladder set in it too, and all past the map's edge).
const PLAIN_STONE = '#6f6862';
const caveWall = (map, x, y) => { const t = map.grid[y]?.[x]; return t === undefined || t === TILE.caveWall || PROP_GROUND[t] === 'wall'; };

// 341: the ground of each tile with the paths left out: they are drawn over it (render/paths.js).
const baseOf = (map) => ({ q: 'quarry', z: 'sand' }[map.ground] || 'grass');
const landOf = (map, mapId) => underPath((x, y) => (map.grid[y]?.[x] === undefined ? 'path' : groundAt(map, x, y, mapId)), baseOf(map));
// The palette a map draws with, and its ground from a tile set where it has one; only: the tiles to draw (a patch,
// below), else all of them.
function* paintGround(g, mapId, season, only) {
  const { w: MW, h: MH } = sizeOf(mapId), map = MAPS[mapId];
  const p = { ...PAL[season], season, grid: map.grid, ...(map.theme ? { theme: map.theme } : {}), ...(map.palms ? PALM_TREES : {}), ...(map.dry ? DRY_TREES : {}), ...(map.pool ? { pool: map.pool } : {}) };   // v38: theme (the cavern's sand); v181: dry scrub; v375: grid, so a tile can see its neighbours (render/tiles.js joins)
  const ground = map.base === 'cave' ? CAVE_SHEET.sheet(map.theme) : TERRAIN_SHEET.sheet(season);
  const sheetGround = (!map.base || map.base === 'cave') && ready(ground);   // v85: outdoor ground (v87: and caves) from a tile set
  if (sheetGround && map.base === 'cave') yield* terrainSteps(g, sheet(ground).img, CAVE_SHEET, (x, y) => (map.grid[y][x] === TILE.caveWall || PROP_GROUND[map.grid[y][x]] === 'wall' ? 'wall' : 'floor'), 'floor', MW, MH, null, only, roomFloor(g, mapId));   // 278: a room with a painted floor
  else if (sheetGround) {
    yield* terrainSteps(g, sheet(ground).img, TERRAIN_SHEET, landOf(map, mapId), baseOf(map), MW, MH,
      (x, y) => { if (groundAt(map, x, y, mapId) === 'grass') drawFlowers(g, x, y, p, map.salt); }, only, map.land ? sandGround(g) : map.floor ? floorPicture(g, FLOORS[map.floor], season) : null, floorPatches(g, map, sheet(ground).img, TERRAIN_SHEET.size, season));   // 273, 315, 317
  }
  return { p, sheetGround };
}
// 315: a map's floor from its own picture, a tile at a time, or null until it has loaded.
const floorPicture = (g, F, season) => (ready(F.sheet) ? (x, y) => g.drawImage(sheet(F.sheet).img, (x * T) % F.w, (y * T) % F.h + (season === 'Winter' ? F.snow : F.bare), T, T, x * T, y * T, T, T) : null);
// v381: tiles changed in place (tiles:changed { map, tiles: [[x, y], ...] }: a rock broken, weeds cut, a caving floor's
// rubble): only they and the tiles round them (their art joins their neighbours) are painted again on the cached
// background, in every season it is cached for, pixel for pixel as a whole redraw would. A broken rock costs a
// fraction of a millisecond instead of the whole map (8 ms in the mine, about 35 ms on a slow phone). What stands
// (trees, 281) is not in the picture; only the great trees moving (elders.js) has the map drawn again whole.
// 341: the ground each tile was painted on, outdoors, and whether changed tiles have made it another there or beside them.
function landsOf(mapId) {
  const map = MAPS[mapId];
  return map.base || map.plan || pictured(mapId) ? null : map.grid.map((row, y) => Array.from(row, (t, x) => groundAt(map, x, y, mapId)));
}
function relaid({ lands }, mapId, cells) {
  let other = false;
  if (lands) for (const [cx, cy] of cells) for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) {
    if (lands[y]?.[x] === undefined) continue;
    const k = groundAt(MAPS[mapId], x, y, mapId);
    if (k !== lands[y][x]) { lands[y][x] = k; other = true; }
  }
  return other;
}
function patch(e, mapId, season, cells) {
  const map = MAPS[mapId], { w, h } = sizeOf(mapId), ring = new Map(), more = new Map();
  if (eldersOf(mapId).key !== e.elders) return false;   // 206
  const add = (into, x, y) => { if (x >= 0 && y >= 0 && x < w && y < h) into.set(`${x},${y}`, [x, y]); };
  const J = relaid(e, mapId, cells) ? 4 : 2;   // 341: 4 where the ground itself is another: a path's edge reads two tiles, the ground under it one more, and its grass leans over the next; how far a tile's art reads its neighbours (a room plan's north wall, a cave wall's face: two tiles down; 304: the edge of the ground under a thing, which its own neighbours choose)
  for (const [x, y] of cells) for (let b = -J; b <= J; b++) for (let a = -J; a <= J; a++) add(ring, x + a, y + b);
  for (const [x, y] of ring.values()) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) add(more, x + a, y + b);   // art that reaches over its edge
  const g = e.bg.getContext('2d');
  g.save(); g.beginPath();
  for (const [x, y] of ring.values()) g.rect(x * T, y * T, T, T);
  g.clip();
  const order = [...more.values()].sort((A, B) => A[1] - B[1] || A[0] - B[0]);   // the whole map's order: row by row
  const { missing } = missingWhile(() => drain(paint(g, mapId, season, { more: order })));
  g.restore();
  missing.forEach((n) => e.missing.add(n));
  return true;
}
on('tiles:changed', ({ map: mapId, tiles }) => {
  if (job?.map === mapId) { job = null; ahead(); }   // half painted: begun again
  for (const [key, e] of cache) {
    if (e.map !== mapId) continue;
    e.due = (e.due || []).concat(tiles);
    if (views().some((v) => v.map === mapId)) fresh(key);
    else if (!pending) { pending = true; setTimeout(() => whenIdle(drawAhead), SETTLE); }
  }
});

// 369: the tiles a kept picture has yet to paint again (e.due). Only a map somebody sees is painted at once; the others wait for
// what frames leave over (drawAhead) or for you to walk in (arrive), as a night changes tiles all over the valley in one
// frame. Whether the picture is there and up to date; one that cannot be patched is let go.
function fresh(key) {
  const e = cache.get(key);
  if (!e?.due) return !!e;
  const cells = [...new Map(e.due.map((c) => [c.join(), c])).values()], { w, h } = MAPS[e.map] ? sizeOf(e.map) : { w: 0, h: 0 };
  e.due = null;
  // another look of the map (a floor of another band), a tree grown or felled, or so much that painting it whole is quicker
  if (MAPS[e.map] && key === keyOf(e.map, e.season) && cells.length * 4 <= w * h && patch(e, e.map, e.season, cells)) return true;
  forget(key);
  return false;
}

const keyOf = (mapId, season) => mapId + '-' + season + (MAPS[mapId].theme || '');
function backgroundOf(mapId, season) {
  const key = keyOf(mapId, season);
  const e = fresh(key) && cache.get(key);
  if (e) { cache.delete(key); cache.set(key, e); return e; }   // most recently used
  const other = job?.key === key ? null : job;   // 307: walked in while it was being painted: only the rest of it is left
  if (other || !job) job = begin(mapId, season);
  try { work(Infinity); } finally { job = other; }
  return cache.get(key);
}
// 307: the background being painted: { key, map, season, steps, missing (sheets it lacked) }, one at a time.
let job = null;
const begin = (mapId, season) => ({ key: keyOf(mapId, season), map: mapId, season, steps: renderBackground(mapId, season), missing: new Set() });
// Paints on for ms; true when it is done and in the cache.
function work(ms) {
  const j = job;
  job = null;   // an error on the way drops it, never leaves it half done
  const { value: s, missing } = missingWhile(() => slice(j.steps, ms));
  missing.forEach((n) => j.missing.add(n));
  if (!s.done) { job = j; return false; }
  const e = { ...s.value, map: j.map, season: j.season, missing: j.missing, px: s.value.bg.width * s.value.bg.height };
  cache.set(j.key, e); used += e.px;
  while (used > (light() ? BUDGET / 2 : BUDGET) && cache.size > 1) forget(cache.keys().next().value);   // the least recently used
  return true;
}
const cached = () => backgroundOf(mapNow(), seasonIn(mapNow(), today().season));
// v381: a map's cached background as it stands (tools and browser checks compare a patched one with a fresh one).
export const backgroundCanvas = (mapId) => backgroundOf(mapId, seasonIn(mapId, today().season)).bg;

// v297: the maps one step from where the farmer stands are drawn while the browser is idle, so walking through a
// door or off an edge finds its background ready instead of drawing it in that frame. Neighbours: where this map's
// exits lead, then every map whose exits lead here (the rooms behind the doors: homes, shops, the house).
const queue = [], SETTLE = 400;   // ms after arriving before the neighbours start
let pending = false;
// 307: a slice at a time, in what a frame leaves over (core/slices.js whenIdle), never a map in one go: the big ones took up to a second on a phone, a freeze just after you walked in.
export function neighbours(mapId) {
  const out = new Set(Object.values(MAPS[mapId]?.exits || {}).map((e) => e.to));
  for (const [id, m] of Object.entries(MAPS)) if (Object.values(m.exits || {}).some((e) => e.to === mapId)) out.add(id);
  out.delete(mapId);
  return [...out].filter((id) => MAPS[id]?.grid?.length);
}
function ahead() {
  if (!mapNow() || !MAPS[mapNow()]) return;
  const season = today().season;
  queue.length = 0;
  for (const id of neighbours(mapNow())) if (!cache.has(keyOf(id, seasonIn(id, season)))) queue.push(id);
  if (job && !queue.includes(job.map) && !views().some((v) => v.map === job.map)) job = null;   // it was next to where you were (312: not where you are: what is painted of it is kept)
  if (queue.length && !pending) { pending = true; setTimeout(() => whenIdle(drawAhead), SETTLE); }   // not in the frames you arrive in
}
function drawAhead(ms) {
  pending = false;
  if (!mapNow()) return;
  if (job && job.key !== keyOf(job.map, seasonIn(job.map, today().season))) job = null;   // it looks different by now
  const late = !job && [...cache].find(([, e]) => e.due);   // 369: one a turn
  if (late) { fresh(late[0]); pending = true; whenIdle(drawAhead); return; }
  while (!job && queue.length) { const id = queue.shift(), season = seasonIn(id, today().season); if (!cache.has(keyOf(id, season))) job = begin(id, season); }
  if (!job) return;
  const here = keyOf(mapNow(), seasonIn(mapNow(), today().season));
  if (work(ms) && cache.has(here)) { const e = cache.get(here); cache.delete(here); cache.set(here, e); }   // the map you stand on stays newest
  if (job || queue.length) { pending = true; whenIdle(drawAhead); }
}
on('map:changed', () => { coming = { ready: new Set(), steps: null }; ahead(); });
on('game:loaded', () => { coming = { ready: new Set(), steps: null }; ahead(); });

// 312: arriving on a map no picture is painted of yet (a mine floor, made as you climb down) froze the game while its
// first frame painted it, up to half a second on a phone. Now that work is done a few ms a frame before the map is
// shown, the world holding still (main.js, render/veil.js): the picture, then what else the first frame would work out
// and keep (core/registry.js addArrival). arrive(ms) does ms of it and returns true once every view has its map.
// Only on arriving: a picture dropped while you stand on its map is painted in the frame that needs it, as ever.
// 363: and then that frame itself, once out of sight (render/rehearse.js).
function* readySteps(mapId, key) { yield* arrivalSteps(mapId); yield* rehearse(key); }
let coming = null;   // { ready: whose view has its map, steps: what is under way for the next }
export const arriving = () => !!coming;
export function arrive(ms) {
  const end = performance.now() + ms, left = () => Math.max(1, end - performance.now());
  for (const v of coming ? views() : []) {
    if (coming.ready.has(v.who)) continue;
    const season = seasonIn(v.map, today().season), key = keyOf(v.map, season);
    if (!fresh(key)) {
      if (job?.key !== key) job = begin(v.map, season);
      if (!work(left())) return false;
      ahead();   // what was being painted when you walked in takes its turn again
    }
    G.view = v.farmer; G.drawing = v;   // as while it draws
    try { if (!slice(coming.steps ||= readySteps(v.map, key), left()).done) return false; }
    finally { G.view = null; G.drawing = null; }
    coming.steps = null; coming.ready.add(v.who);
    if (performance.now() >= end) return false;
  }
  coming = null;
  return true;
}
const background = () => cached().bg;

// v139: one view per farmer (render/views.js); G.view is the farmer a view follows while it draws, so the light
// after dark, the dark of the mine and the facing outline open around them.
const BEYOND = '#14100c';   // the dark round a room
export function draw(c) {
  c.imageSmoothingEnabled = false;
  const list = views();
  for (const v of list) {
    c.save();
    if (list.length > 1) { c.beginPath(); c.rect(v.x0, 0, v.w, v.h); c.clip(); }
    c.translate(v.x0 - v.cam, -v.camY);   // v156: the camera moves both ways over a map larger than the screen
    // 176: their half draws their map through mapNow() (core/game.js); the save is never touched to draw.
    G.view = v.farmer; G.drawing = v;
    const end = sizeOf(v.map).w * T;
    if (v.cam + v.w > end) { c.fillStyle = BEYOND; c.fillRect(end, v.camY, v.cam + v.w - end, v.h); }   // 225: past a room's right wall there is no picture, so last frame's would show
    try { drawWorld(c); } finally { G.view = null; G.drawing = null; c.restore(); }
  }
  if (list.length > 1) { c.fillStyle = '#1c1612'; c.fillRect(list[1].x0 - 1, 0, 2, list[1].h); }   // the line between the halves
}

// v307: the outline only for tools that need a precise tile (data/reach.js).
const OUTLINE = new Set(REACH.outline);

function drawWorld(c) {
  const sk = G.shake;   // v74: screen shake (systems/animation.js)
  c.save();
  if (sk) { const m = sk.mag * Math.min(1, sk.t / sk.max * 1.5); const s = visible(); c.fillStyle = '#000'; c.fillRect(s.x, s.y, s.w, s.h); c.translate(Math.round((Math.random() - 0.5) * 2 * m), Math.round((Math.random() - 0.5) * 2 * m)); }
  c.drawImage(background(), 0, 0);
  // Roadmap 179: who stands is gathered first, so the shadow pass (systems/castshadows.js, under them) sees their casters.
  const entities = collectEntities();
  if (G.drawing) G.drawing.entities = entities;
  drawLayers(c, 0, 49);
  const who = G.view || G.S, f = facingOf(who), t = tileAt(f.tx, f.ty);
  const tallRock = ROCKS[t] && hasTallRock(rockLook(MAPS[mapNow()]));   // roadmap 190: over a rock that would hide it
  const outline = () => { if (t && !G.cut && OUTLINE.has(slotKind(who)) && ![TILE.tree, TILE.caveWall, TILE.glassWall, TILE.wall, TILE.outside].includes(t))   // v240: no facing outline in a cutscene
    { c.strokeStyle = 'rgba(255,246,214,.6)'; c.lineWidth = 1; c.strokeRect(f.tx * T + 0.5, f.ty * T + 0.5, T - 1, T - 1); } };
  if (!tallRock) outline();
  drawEntities(c, entities.sort((a, b) => a.y - b.y));
  if (tallRock) outline();
  drawLayers(c, 50, 1999);   // the light pass is one of them (data/lighting.js LIGHT_Z)
  c.restore();
}
