// Composes a frame: cached background, ground layers, facing outline, y-sorted entities, overlays, the light of the hour, layers above it.
import { G } from '../core/game.js';
import { T, DIRS } from '../core/constants.js';
import { on } from '../core/events.js';
import { drawLayers, collectEntities } from '../core/registry.js';
import { today } from '../core/time.js';
import { MAPS, sizeOf } from '../data/maps.js';
import { PAL, DRY_TREES } from '../data/seasons.js';
import { LIGHT, NIGHT_FROM } from '../data/atmosphere.js';
import { SANITY } from '../data/sanity.js';
import { drawGrass, drawPath, drawTree, treeStamp, drawWater, drawRock, drawCaveFloor, drawGreenhouseFloor, drawGlassWall, drawQuarry, drawSand, drawBowl, drawRavine, drawBridge, drawBrokenBridge, drawHouseTile, drawTerrain, drawFlowers, drawBuilding, drawProp, coveredTiles, HOUSE_ART, CAVE_ART, PROP_ART, PROP_GROUND } from './tiles.js';
import { facing, tileAt } from '../systems/world.js';
import { slotKind } from '../data/hotbar.js';
import { REACH } from '../data/reach.js';
import { WALLPAPERS, FLOORS } from '../data/furniture.js';
import { TERRAIN_SHEET, CAVE_SHEET } from '../data/sprites.js';
import { drawCaveDecor, dressRock, drawFloorPatch } from './caveDecor.js';   // roadmap 161 (166: drawFloorPatch)
import { drawSetPiece } from './setPieces.js';   // roadmap 167
import { PIECE } from '../data/setPieces.js';
import { ROCKS } from '../data/minerals.js';
import { drawHomeTile } from './interiors.js';
import { ready, sheet, onSheet, missingWhile } from './sheets.js';
import { addLayer } from '../core/registry.js';
import { WIND } from '../data/atmosphere.js';
import { lean, shiftOf } from '../systems/wind.js';
import { outdoorLights } from '../systems/nightlights.js';
import { views, visible } from './views.js';
import { drawCover } from './scenery.js';

// v297: drawn backgrounds by map and season, most recently used last (a Map keeps insertion order). Their canvases
// hold at most BUDGET pixels (4 bytes each: about 48 MB, room for most of the world); past that the least recently
// used goes.
const BUDGET = 12e6;
const cache = new Map();
let used = 0;
const forget = (key) => { used -= cache.get(key).px; cache.delete(key); };
const drop = () => { cache.clear(); used = 0; queue.length = 0; };
on('season:changed', () => { drop(); ahead(); });
on('game:reset', drop);
// v298: a change that names its map(s) (world:changed 'mine', or a list) redraws only those; one that names none,
// every map. Breaking a rock in the mine no longer throws away the village.
on('world:changed', (ids) => {
  if (ids == null) drop();
  else { const gone = new Set([].concat(ids)); for (const [key, e] of cache) if (gone.has(e.map)) forget(key); }
  ahead();
});
// v85: redraw a background once a sheet it lacked arrives (ground, cave, wallpaper, floors); v297: only those
// backgrounds, so a sheet arriving no longer sends every visited map back to be drawn again.
onSheet((name) => { let gone = false; for (const [key, e] of cache) if (e.missing.has(name)) { forget(key); gone = true; } if (gone) ahead(); });

const TILE_ART = { b: drawBowl, O: drawWater, T: drawTree, R: drawRock, w: drawGlassWall, 'ǀ': drawRavine, 'ǂ': drawBrokenBridge, 'ǃ': drawBridge, ...CAVE_ART };   // 77q: the quarry ravine and bridge

// v103: a map's tree tiles keep only their trunk foot in the background; their crowns go to a canvas of their own
// drawn every frame below, leaning in the wind (systems/wind.js).
const CROWN = 12;   // rows of a tree tile that sway (drawTree's crown and its shadow)
function renderBackground(mapId, season) {
  const { w: MW, h: MH } = sizeOf(mapId);   // v156: the map's own size (larger than the screen behind a camera)
  const c = document.createElement('canvas'); c.width = MW * T; c.height = MH * T;
  // v297: the crowns canvas only for a map with trees (no room indoors needs one)
  let crowns = null, k = null;
  const crownCtx = () => k || (crowns = Object.assign(document.createElement('canvas'), { width: MW * T, height: MH * T }), k = crowns.getContext('2d'));
  const trees = paint(c.getContext('2d'), mapId, season, null, crownCtx);
  // One canvas per wind band (data/atmosphere.js WIND.tree) holding that band of every crown, so a column of
  // trees leans with one copy per band.
  const bands = !trees.length ? [] : WIND.tree.map(([a, b]) => {   // v297: none for a map without trees
    const y0 = Math.round(a * CROWN), y1 = Math.round(b * CROWN), bc = document.createElement('canvas'); bc.width = MW * T; bc.height = MH * T;
    const bg = bc.getContext('2d');
    for (const [x, y] of trees) bg.drawImage(crowns, x * T, y * T + y0, T, y1 - y0, x * T, y * T + y0, T, y1 - y0);
    return bc;
  });
  return { bg: c, bands, cols: [...new Set(trees.map(([x]) => x))], trees: new Set(trees.map(([x, y]) => `${x},${y}`)) };
}

// v381: paints a map's background onto g, the whole map (area null) or, for a patch (below), area.ring (the tiles
// painted again, under a clip) and area.more (those and the tiles round them, whose art may reach over their edges).
// In order: the ground, cover, every tile's art, the buildings. Returns the tree tiles drawn (their crowns go to
// crownCtx(), when given).
function paint(g, mapId, season, area, crownCtx) {
  const { w: MW, h: MH } = sizeOf(mapId), map = MAPS[mapId];
  let tiles = area?.more;
  if (!tiles) { tiles = []; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) tiles.push([x, y]); }
  const { p, sheetGround } = paintGround(g, mapId, season, area ? tiles : null);
  for (const [x, y] of tiles) {
    const t = map.grid[y][x];
    if (map.plan) { drawHomeTile(g, x, y, map); continue; }   // v97: a cottage's own rooms (v98: or a building's)
    if (map.base === 'house') { drawHouseTile(g, x, y, t, map.grid[y + 1]?.[x], WALLPAPERS, FLOORS, map.decor); continue; }
    if (sheetGround) continue;
    if (map.base === 'cave') drawCaveFloor(g, x, y, p);
    else if (map.base === 'greenhouse') { if (t !== 'E') drawGreenhouseFloor(g, x, y, t); }
    else if (t === 'P' || t === 'E' || t === 'F') drawPath(g, x, y, p);   // v229: the fountain stands on the plaza
    else if (t === 'q' || (map.ground === 'q' && t !== 'T')) drawQuarry(g, x, y, p);   // v44: the quarry's rocks sit on stone
    else if (t === 'z' || (map.ground === 'z' && (t !== 'T' || map.dry))) drawSand(g, x, y, p);   // v43: the beach's rocks sit on sand
    else drawGrass(g, x, y, p, map.salt);
  }
  if (!map.base && !map.plan) drawCover(g, mapId, p, season, area ? tiles : null);   // v195: flowers, ferns, pebbles, shells (render/scenery.js)
  const under = underBuildings(map), trees = [];
  for (const [x, y] of tiles) {
    if (map.base === 'house') { const ha = HOUSE_ART[map.grid[y][x]]; if (ha) ha(g, x, y, map.grid); continue; }
    const t = map.grid[y][x], art = TILE_ART[t];
    if (map.base === 'cave' && t === PIECE) { drawSetPiece(g, x, y, map); continue; }   // roadmap 167: a set-piece, a tile at a time
    if (map.base === 'cave' && t === 'f') { if (map.theme) drawCaveDecor(g, x, y, map.theme, map.grid[y - 1]?.[x]); continue; }   // roadmap 161: each band's own floor litter and hangings
    if (map.base === 'cave' && map.theme && ROCKS[t]) drawFloorPatch(g, x, y, map.theme);   // roadmap 166: the floor's patch runs on under a rock
    if (sheetGround && PROP_ART[t] && map.base === 'cave' && ROCKS[t]) dressRock(g, x, y, map.theme, (c) => drawProp(c, t, x, y, p), t);   // roadmap 161: rocks dressed for their band (165: drawn for it)
    else if (sheetGround && PROP_ART[t]) drawProp(g, t, x, y, p);   // v89: the prop alone, its ground is in the tile set
    else if (art === drawTree && under.has(`${x},${y}`)) continue;   // v226: the building stands in front of it
    else if (art === drawTree) {   // v183: the trunk foot never comes back from the crowns canvas (copying out of a canvas
      if (crownCtx) art(crownCtx(), x, y, p);   // being drawn stalled it, 258 times in town, polish 76d); v297: it is the
      g.drawImage(treeStamp(x, y, p), 0, CROWN, T, T - CROWN, x * T, y * T + CROWN, T, T - CROWN);   // lower rows of the tree's stamp
      trees.push([x, y]);
    }
    else if (art && !(sheetGround && (map.base === 'cave' ? t === 'X' : t === 'O'))) art(g, x, y, p);   // v85: outdoor water (v87: cave walls) are in the tile set
  }
  (map.objects || []).forEach((o) => drawBuilding(g, p, o));   // v88: from the building sheets (a patch's clip keeps the rest)
  return trees;
}
const underBuildings = (map) => new Set((map.objects || []).flatMap(coveredTiles));   // v226: no tree crowns over a building's picture

// The palette a map draws with, and its ground from a tile set where it has one; only: the tiles to draw (a patch,
// below), else all of them.
function paintGround(g, mapId, season, only) {
  const { w: MW, h: MH } = sizeOf(mapId), map = MAPS[mapId];
  const p = { ...PAL[season], season, grid: map.grid, ...(map.theme ? { theme: map.theme } : {}), ...(map.dry ? DRY_TREES : {}) };   // v38: theme (the cavern's sand); v181: dry scrub; v375: grid, so a tile can see its neighbours (render/tiles.js joins)
  const ground = map.base === 'cave' ? CAVE_SHEET.sheet(map.theme) : TERRAIN_SHEET.sheet(season);
  const sheetGround = (!map.base || map.base === 'cave') && ready(ground);   // v85: outdoor ground (v87: and caves) from a tile set
  if (sheetGround && map.base === 'cave') drawTerrain(g, sheet(ground).img, CAVE_SHEET, (x, y) => (map.grid[y][x] === 'X' || PROP_GROUND[map.grid[y][x]] === 'wall' ? 'wall' : 'floor'), 'floor', MW, MH, null, only);
  else if (sheetGround) {
    drawTerrain(g, sheet(ground).img, TERRAIN_SHEET, (x, y) => groundOf(map, map.grid[y][x]), { q: 'quarry', z: 'sand' }[map.ground] || 'grass', MW, MH,
      (x, y) => { if (groundOf(map, map.grid[y][x]) === 'grass') drawFlowers(g, x, y, p, map.salt); }, only);
  }
  return { p, sheetGround };
}
// v381: tiles changed in place (tiles:changed { map, tiles: [[x, y], ...] }: a rock broken, weeds cut, a caving floor's
// rubble): only they and the tiles round them (their art joins their neighbours) are painted again on the cached
// background, in every season it is cached for, pixel for pixel as a whole redraw would. A broken rock costs a
// fraction of a millisecond instead of the whole map (8 ms in the mine, about 35 ms on a slow phone). A tree grown
// or felled moves the swaying crowns too, so that map is drawn again whole.
function patch(e, mapId, season, cells) {
  const map = MAPS[mapId], { w, h } = sizeOf(mapId), ring = new Map(), more = new Map();
  const under = underBuildings(map);
  if (cells.some(([x, y]) => (TILE_ART[map.grid[y]?.[x]] === drawTree && !under.has(`${x},${y}`)) !== e.trees.has(`${x},${y}`))) return false;
  const add = (into, x, y) => { if (x >= 0 && y >= 0 && x < w && y < h) into.set(`${x},${y}`, [x, y]); };
  const J = map.plan ? 2 : 1;   // how far a tile's art reads its neighbours (a room plan's north wall: two tiles down)
  for (const [x, y] of cells) for (let b = -J; b <= J; b++) for (let a = -J; a <= J; a++) add(ring, x + a, y + b);
  for (const [x, y] of ring.values()) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) add(more, x + a, y + b);   // art that reaches over its edge
  const g = e.bg.getContext('2d');
  g.save(); g.beginPath();
  for (const [x, y] of ring.values()) g.rect(x * T, y * T, T, T);
  g.clip();
  const order = [...more.values()].sort((A, B) => A[1] - B[1] || A[0] - B[0]);   // the whole map's order: row by row
  const { missing } = missingWhile(() => paint(g, mapId, season, { more: order }, null));
  g.restore();
  missing.forEach((n) => e.missing.add(n));
  return true;
}
on('tiles:changed', ({ map: mapId, tiles }) => {
  const map = MAPS[mapId];
  for (const [key, e] of cache) {
    if (e.map !== mapId) continue;
    if (!(map && key === keyOf(mapId, e.season) && patch(e, mapId, e.season, tiles))) forget(key);   // another look of the map (a floor of another band), or a tree grown or felled
  }
});

// v85: the terrain each outdoor tile shows on the terrain sheet (the same choice as the code art above).
function groundOf(map, t) {
  if (t === 'P' || t === 'E' || t === 'F') return 'path';   // v229: the village fountain stands on the plaza's path
  if (t === 'O') return 'water';
  if (t === 'q' || (map.ground === 'q' && t !== 'T')) return 'quarry';
  if (t === 'z' || (map.ground === 'z' && (t !== 'T' || map.dry)) || PROP_GROUND[t] === 'sand') return 'sand';   // v181: dry maps' trees stand on sand
  return 'grass';
}

const keyOf = (mapId, season) => mapId + '-' + season + (MAPS[mapId].theme || '');
function backgroundOf(mapId, season) {
  const key = keyOf(mapId, season);
  let e = cache.get(key);
  if (e) { cache.delete(key); cache.set(key, e); return e; }   // most recently used
  const { value, missing } = missingWhile(() => renderBackground(mapId, season));
  e = { ...value, map: mapId, season, missing, px: value.bg.width * value.bg.height * (1 + value.bands.length) };
  cache.set(key, e); used += e.px;
  while (used > BUDGET && cache.size > 1) forget(cache.keys().next().value);   // the least recently used
  return e;
}
const cached = () => backgroundOf(G.S.map, today().season);
// v381: a map's cached background as it stands (tools and browser checks compare a patched one with a fresh one).
export const backgroundCanvas = (mapId) => backgroundOf(mapId, today().season).bg;

// v297: the maps one step from where the farmer stands are drawn while the browser is idle, so walking through a
// door or off an edge finds its background ready instead of drawing it in that frame. Neighbours: where this map's
// exits lead, then every map whose exits lead here (the rooms behind the doors: homes, shops, the house).
const queue = [], SETTLE = 400;   // ms after arriving before the neighbours start
let pending = false;
const idle = globalThis.requestIdleCallback ? (fn) => requestIdleCallback(fn, { timeout: 300 }) : (fn) => setTimeout(fn, 100);   // a busy game loop still gets them drawn
export function neighbours(mapId) {
  const out = new Set(Object.values(MAPS[mapId]?.exits || {}).map((e) => e.to));
  for (const [id, m] of Object.entries(MAPS)) if (Object.values(m.exits || {}).some((e) => e.to === mapId)) out.add(id);
  out.delete(mapId);
  return [...out].filter((id) => MAPS[id]?.grid?.length);
}
function ahead() {
  if (!G.S?.map || !MAPS[G.S.map]) return;
  const season = today().season;
  queue.length = 0;
  for (const id of neighbours(G.S.map)) if (!cache.has(keyOf(id, season))) queue.push(id);
  if (queue.length && !pending) { pending = true; setTimeout(() => idle(drawAhead), SETTLE); }   // not in the frames you arrive in
}
function drawAhead() {
  pending = false;
  const id = queue.shift();
  if (!id || !G.S?.map) return;
  const here = keyOf(G.S.map, today().season);
  backgroundOf(id, today().season);
  if (cache.has(here)) { const e = cache.get(here); cache.delete(here); cache.set(here, e); }   // the map you stand on stays newest
  if (queue.length) { pending = true; idle(drawAhead); }
}
on('map:changed', ahead);
on('game:loaded', ahead);
const background = () => cached().bg;

// v103: the tree crowns, under everything else, each band of each column leaning with the wind there.
addLayer(4, (c) => {
  const { bands, cols } = cached(), h = sizeOf(G.S.map).h * T;
  for (const x of cols) {
    const X = x * T, l = lean(X);
    bands.forEach((bc, i) => c.drawImage(bc, X, 0, T, h, X + shiftOf(l, WIND.tree[i][2]), 0, T, h));
  }
});

// v139: one view per farmer (render/views.js); G.view is the farmer a view follows while it draws, so the light
// after dark, the dark of the mine and the facing outline open around them.
export function draw(c) {
  c.imageSmoothingEnabled = false;
  const list = views();
  for (const v of list) {
    c.save();
    if (list.length > 1) { c.beginPath(); c.rect(v.x0, 0, v.w, v.h); c.clip(); }
    c.translate(v.x0 - v.cam, -v.camY);   // v156: the camera moves both ways over a map larger than the screen
    // v140: their half draws their map: G.S.map is theirs while it draws, G.youMap keeps yours (so you are not
    // drawn on a map you are not on).
    const yours = G.S.map, apart = v.farmer !== G.S && v.farmer.map !== yours;
    G.view = v.farmer; G.drawing = v;
    if (apart) { G.youMap = yours; G.S.map = v.farmer.map; }
    try { drawWorld(c); } finally { G.view = null; G.drawing = null; if (apart) { G.S.map = yours; G.youMap = null; } c.restore(); }
  }
  if (list.length > 1) { c.fillStyle = '#1c1612'; c.fillRect(list[1].x0 - 1, 0, 2, list[1].h); }   // the line between the halves
}

// v307: the outline only for tools that need a precise tile (data/reach.js).
const OUTLINE = new Set(REACH.outline);
// The tile the farmer a view follows is facing.
function facingOf(p) {
  if (p === G.S) return G.target || facing();   // v306: the tile Use would reach (systems/reach.js)
  const [dx, dy] = DIRS[p.dir];
  return { tx: Math.floor(p.x / T) + dx, ty: Math.floor((p.y - 2) / T) + dy };
}

function drawWorld(c) {
  const sk = G.shake;   // v74: screen shake (systems/animation.js)
  c.save();
  if (sk) { const m = sk.mag * Math.min(1, sk.t / sk.max * 1.5); const s = visible(); c.fillStyle = '#000'; c.fillRect(s.x, s.y, s.w, s.h); c.translate(Math.round((Math.random() - 0.5) * 2 * m), Math.round((Math.random() - 0.5) * 2 * m)); }
  c.drawImage(background(), 0, 0);
  drawLayers(c, 0, 49);
  const who = G.view || G.S, f = facingOf(who), t = tileAt(f.tx, f.ty);
  if (t && !G.cut && OUTLINE.has(slotKind(who)) && !['T', 'X', 'w', 'I', '.'].includes(t))   // v240: no facing outline in a cutscene
    { c.strokeStyle = 'rgba(255,246,214,.6)'; c.lineWidth = 1; c.strokeRect(f.tx * T + 0.5, f.ty * T + 0.5, T - 1, T - 1); }
  collectEntities().sort((a, b) => a.y - b.y).forEach((e) => e.draw(c));
  drawLayers(c, 50, 999);
  const here = MAPS[G.S.map];
  if (here.sky || (here.base !== 'cave' && here.base !== 'house')) tint(c);   // v394: a cave map under the sky (the Peak's floors) takes the hour's light
  drawLayers(c, 1000, 1999);   // v72: above the tint (fireflies)
  c.restore();
}

// v72: the light of the hour (data/atmosphere.js LIGHT); after dark it opens around the player.
// v100: the blended keyframe of the hour, also for the indoor light (systems/indoors.js).
export function lightAt(minute) {
  const time = Math.min(minute, SANITY.dawn), k = LIGHT.findIndex((f) => f[0] > time);   // roadmap 138b: on to dawn (it stopped at the 2 am faint)
  const [a, b] = k <= 0 ? [LIGHT[LIGHT.length - 1], LIGHT[LIGHT.length - 1]] : [LIGHT[k - 1], LIGHT[k]];
  const f = b[0] === a[0] ? 0 : (time - a[0]) / (b[0] - a[0]), mix = (i) => Math.round(a[i] + (b[i] - a[i]) * f);
  return { time, rgb: `${mix(1)},${mix(2)},${mix(3)}`, alpha: a[4] + (b[4] - a[4]) * f };
}
// v105: outdoor lights (systems/nightlights.js) cut pools out of it and glow warm over them. The pools and glows
// are drawn once into two canvases, redrawn only when a light comes on or goes out.
let shade = null, lit = { key: null, mask: null, glow: null };
// v156: as large as the map, so pools and glows sit where their lights are on a map larger than the screen.
const mapPx = () => { const s = sizeOf(G.S.map); return { width: s.w * T, height: s.h * T }; };
const canvas = () => Object.assign(document.createElement('canvas'), mapPx());
const fit = (cv) => { const p = mapPx(); if (cv.width !== p.width || cv.height !== p.height) Object.assign(cv, p); return cv; };
function pool(g, l, r, a0, a1) {
  const gr = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, r);
  gr.addColorStop(0, a0); gr.addColorStop(1, a1);
  g.fillStyle = gr; g.fillRect(l.x - r, l.y - r, r * 2, r * 2);
}
function lightCanvases(lights) {
  const key = G.S.map + lights.map((l) => `${l.x},${l.y}`).join(';');
  if (lit.key === key) return lit;
  const mask = fit(lit.mask || canvas()), glow = fit(lit.glow || canvas()), m = mask.getContext('2d'), g = glow.getContext('2d');
  m.clearRect(0, 0, mask.width, mask.height); g.clearRect(0, 0, glow.width, glow.height);
  g.globalCompositeOperation = 'lighter';
  for (const l of lights) { pool(m, l, l.r, 'rgba(0,0,0,.85)', 'rgba(0,0,0,0)'); pool(g, l, l.r * 0.8, `rgba(${l.rgb},.35)`, `rgba(${l.rgb},0)`); }
  return (lit = { key, mask, glow });
}
function tint(c) {
  const { time, rgb, alpha } = lightAt(G.S.time);
  if (alpha <= 0.01) return;
  const v = visible(), lights = outdoorLights(), k = lights.length ? fit(shade ||= canvas()).getContext('2d') : c;
  if (lights.length) { k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, shade.width, shade.height); }
  if (time < NIGHT_FROM) { k.fillStyle = `rgba(${rgb},${alpha})`; k.fillRect(v.x, v.y, v.w, v.h); }
  else {
    const p = G.view || G.S, g = k.createRadialGradient(p.x, p.y, T * 1.5, p.x, p.y, T * 7);
    g.addColorStop(0, `rgba(${rgb},${alpha * 0.55})`); g.addColorStop(1, `rgba(${rgb},${alpha})`);
    k.fillStyle = g; k.fillRect(v.x, v.y, v.w, v.h);
  }
  if (!lights.length) return;
  const { mask, glow } = lightCanvases(lights);
  k.globalCompositeOperation = 'destination-out'; k.drawImage(mask, 0, 0);
  c.drawImage(shade, 0, 0);
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = alpha; c.drawImage(glow, 0, 0); c.restore();
}
