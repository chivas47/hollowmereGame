// Crafted objects on the farm and in the greenhouse: the kit slot places them, facing one opens it,
// they draw every frame. Placed objects write a solid 'Y' tile into their map's grid at runtime;
// the save keeps G.S.placed, keyed by placeKey() ("x,y" on the farm, "greenhouse:x,y" inside).
// Paths and open gates write a walkable 'P' instead. Trees, fences, gates and paths are drawn by
// systems/trees.js and systems/clearing.js; alder cones are planted by clearing.js.
import { G, mapNow, me } from '../core/game.js';
import { motion } from '../core/motion.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addEntities, addLayer } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { PLACEABLES, MACHINES } from '../data/crafting.js';
import { COOP, BARN, GREENHOUSE, STABLE } from '../data/upgrades.js';
import { houseWindowsFor, NIGHT_LIGHTS } from '../data/atmosphere.js';
import { PLACED_SIZES } from '../data/placedSizes.js';
import { drawPlaced } from '../render/sprites.js';
import { drawMadeCard } from '../render/madeCard.js';
import { drawStatue, statueTall } from '../render/statues.js';
import { views, visible } from '../render/views.js';
import { SEE_THROUGH } from '../data/caveHeight.js';
import { soilOf, placedHere, playerTile, facingOf } from './world.js';
import { placeKey, parsePlaceKey } from '../core/tilekey.js';
import { PressKey } from '../core/controls.js';
import { KIT_AGAIN } from '../data/hints.js';
import { slotKind, KIT_SLOT, SEED_SLOT } from '../data/hotbar.js';
import { TILE } from '../data/tiles.js';

const CARD_ROOM = 22;   // px a machine's card needs above its point, so one at the top of the view still shows
const FARMER = 26;     // px a farmer stands
const EDGE = 4 * T;   // px past the view an object is still drawn: it, or its shadow, may reach in
const SELF_DRAWN = new Set(['tree', 'fence', 'gate', 'floor', 'furniture']);
// Furniture goes in the farmhouse on its floor ('h'); everything else on farm grass or greenhouse beds ('g').
const INDOORS = new Set(['house', 'shed', 'attic']);   // v172: the attic   // floors ('h') rather than grass
const ground = (map) => (INDOORS.has(map) ? TILE.boards : TILE.grass);
const canPlaceOn = (map) => INDOORS.has(map) || !!soilOf(map);
export const tileFor = (p) => (PLACEABLES[p.kind].walk ? TILE.boards : PLACEABLES[p.kind].kind === 'floor' || p.open ? TILE.path : TILE.placed);
const written = new Set();   // placeKey()s this module wrote into a grid
// 137b: a piece that hangs (data/furniture.js wall) goes on a wall's lowest row, the one you face from the floor: a wall
// tile with the room below it (not more wall, nothing, or what hangs on a wall already: the phone _, the attic ladder ʌ,
// a farmhouse window).
// It leaves the grid as it is (the wall stays solid).
const WALLISH = new Set([TILE.wall, TILE.outside, TILE.phone, TILE.atticLadder]);
export const hangs = (kind) => !!PLACEABLES[kind]?.wall;
const windowAt = (map, x, y) => map === 'house' && houseWindowsFor(me()).some(([wx, wy]) => wx === x && wy === y);   // the farmhouse's windows
export const onWall = (map, x, y) => { const g = MAPS[map]?.grid; return INDOORS.has(map) && g?.[y]?.[x] === TILE.wall && !!g[y + 1]?.[x] && !WALLISH.has(g[y + 1][x]) && !windowAt(map, x, y); };
const fitsAt = (map, x, y, kind) => (hangs(kind) ? onWall(map, x, y) : MAPS[map]?.grid[y]?.[x] === ground(map));

const inRect = (x, y, f) => x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h;
const reserved = (map, x, y) => map === 'farm' && (inRect(x, y, COOP.footprint) || inRect(x, y, BARN.footprint) || inRect(x, y, GREENHOUSE.footprint) || inRect(x, y, STABLE.footprint));

function syncGrid() {
  written.forEach((k) => { const { map, x, y } = parsePlaceKey(k); const t = MAPS[map].grid[y]?.[x]; if (t === TILE.placed || t === TILE.path) MAPS[map].grid[y][x] = ground(map); });   // v321: ?. a tile of a larger farm loaded before
  written.clear();
  for (const k of Object.keys(G.S.placed)) {
    const { map, x, y } = parsePlaceKey(k), grid = MAPS[map]?.grid;
    if (!grid || !fitsAt(map, x, y, G.S.placed[k].kind) || reserved(map, x, y)) { G.S.kit[G.S.placed[k].kind]++; emit('picked', G.S.placed[k]); delete G.S.placed[k]; continue; }
    if (hangs(G.S.placed[k].kind)) continue;   // 137b: on a wall, the grid keeps its wall
    grid[y][x] = tileFor(G.S.placed[k]); written.add(k);
  }
}
on('game:loaded', syncGrid);
// 137b: a renovation can open a wall where something hangs (the reading nook): it goes back to the kit.
on('world:changed', (map) => {
  if (!INDOORS.has(map)) return;
  for (const [k, p] of Object.entries(G.S.placed)) {
    const at = parsePlaceKey(k);
    if (at.map !== map || !hangs(p.kind) || onWall(map, at.x, at.y)) continue;
    G.S.kit[p.kind]++; delete G.S.placed[k];
    notify(`The ${PLACEABLES[p.kind].name.toLowerCase()} came off the wall and is back in your kit.`);
    changed();
  }
});

// ---- Kit slot selection (mirrors the seed slot) ----
const owned = (k) => G.S.kit[k] > 0;
const choice = () => Object.keys(PLACEABLES).filter(owned).length > 1;
// 441: the slot a controller's LT presses, again and again to switch: the kit's while you hold it with a choice in it, else the seeds'.
export const switchSlot = () => (slotKind(me()) === 'kit' && choice() ? KIT_SLOT : SEED_SLOT);

export function cycleKit() {
  const S = me(), keys = Object.keys(PLACEABLES), start = keys.indexOf(S.kitSel);
  const order = keys.map((_, i) => keys[(start + 1 + i) % keys.length]);
  S.kitSel = order.find(owned) || S.kitSel;
  announceKit(); changed();
}

export function ensureUsefulKit() {
  if (owned(G.S.kitSel)) return;
  const k = Object.keys(PLACEABLES).find(owned);
  if (k) { G.S.kitSel = k; changed(); }
}

export function announceKit() {
  const S = me(), n = S.kit[S.kitSel];
  if (!Object.keys(PLACEABLES).some(owned)) { notify(`Nothing to place. ${PressKey('craft')} to craft sprinklers and machines.`); return; }
  notify(`Place: ${PLACEABLES[S.kitSel].name}, ${n} in your kit.${choice() ? ` ${KIT_AGAIN()}` : ''}`);
}

// ---- Placing and picking up ----
export function placedAt(tx, ty) { return canPlaceOn(mapNow()) ? G.S.placed[placeKey(mapNow(), tx, ty)] || null : null; }

// Returns a crafted object to the kit. Used by the pick-up button in its dialog, and by undo (v99) on any map.
export function pickUp(tx, ty, mapId = mapNow(), quiet = false) {
  const key = placeKey(mapId, tx, ty), p = G.S.placed[key], grid = MAPS[mapId].grid;
  if (!p || p.item || (p.crop && !p.crop.dead)) return false;   // v217: a garden pot with a living crop stays put
  G.S.kit[p.kind]++;
  emit('picked', p);   // v71: storage.js sends what a chest held to the lost and found
  delete G.S.placed[key];
  if (written.has(key)) grid[ty][tx] = ground(mapId);
  written.delete(key);
  if (!quiet) { emit('unplaced', { map: mapId, x: tx, y: ty, p }); notify(`Picked up the ${PLACEABLES[p.kind].name}.`); }
  changed();
  return true;
}

// v99: puts a picked-up object back where it stood (undo). False with a reason when the tile is no longer free.
export function putBack(mapId, tx, ty, p) {
  const S = me(), key = placeKey(mapId, tx, ty), grid = MAPS[mapId].grid;
  if (!(S.kit[p.kind] > 0)) return 'It is no longer in your kit.';
  if (S.placed[key] || !fitsAt(mapId, tx, ty, p.kind) || soilOf(mapId)?.[`${tx},${ty}`]) return 'Something else is on that tile now.';
  const meTile = playerTile();
  if (mapId === S.map && meTile.tx === tx && meTile.ty === ty) return 'Step off that tile first.';
  S.kit[p.kind]--;
  S.placed[key] = { ...p, item: null, nights: 0, store: p.store && {} };
  if (!S.placed[key].store) delete S.placed[key].store;
  if (!hangs(p.kind)) { grid[ty][tx] = tileFor(S.placed[key]); written.add(key); }
  changed();
  return '';
}

const isTreeAt = (map, x, y) => PLACEABLES[G.S.placed[placeKey(map, x, y)]?.kind]?.kind === 'tree';
const treeNear = (map, x, y) => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => (dx || dy) && isTreeAt(map, x + dx, y + dy)));

// USE.put: above farming (soil) so the kit claims plain grass; below the sword (weapon).
addInteraction(USE.put, ({ tx, ty, tile, mapId, item }) => {
  if (item !== 'kit') return false;
  const S = me(), key = placeKey(mapId, tx, ty), def = PLACEABLES[S.kitSel];
  if (INDOORS.has(mapId)) {   // furniture in the house; furniture, machines and decorations in the shed
    if (hangs(S.kitSel) && owned(S.kitSel)) {   // 137b: on a wall
      if (tile === TILE.boards) { notify(`The ${def.name.toLowerCase()} hangs on a wall. Face the wall from the floor.`); return true; }
      if (!onWall(mapId, tx, ty)) return false;
      if (S.placed[key]) { notify('Something already hangs there.'); return true; }
      S.kit[S.kitSel]--;
      S.placed[key] = { kind: S.kitSel, item: null, nights: 0 };
      emit('placed', { map: mapId, x: tx, y: ty, kind: S.kitSel });
      notify(`Hung the ${def.name}.`);
      changed();
      return true;
    }
    if (tile !== TILE.boards) return false;
    if (!owned(S.kitSel)) { announceKit(); return true; }
    const fits = ['furniture', 'chest', 'sign', 'computer', 'planter'].includes(def.kind) || (mapId === 'shed' && ['machine', 'decor', 'bin'].includes(def.kind));   // v217: garden pots indoors too
    if (!fits) { notify(mapId === 'shed' ? 'Machines, chests, decorations, furniture and garden pots go in the shed.' : 'That belongs outdoors.'); return true; }
    if (S.placed[key]) { notify('Something is already there.'); return true; }
    if (MAPS[mapId].keepClear.includes(`${tx},${ty}`)) { notify('Keep the doorway clear.'); return true; }
    S.kit[S.kitSel]--;
    S.placed[key] = { kind: S.kitSel, item: null, nights: 0 };
    MAPS[mapId].grid[ty][tx] = tileFor(S.placed[key]); written.add(key);
    emit('placed', { map: mapId, x: tx, y: ty, kind: S.kitSel });
    notify(`Placed the ${def.name}.`);
    changed();
    return true;
  }
  if (!soilOf(mapId) || tile !== TILE.grass) return false;
  const soil = soilOf(mapId)[`${tx},${ty}`];
  if (def?.kind === 'furniture' && owned(S.kitSel)) { notify('Furniture goes inside the farmhouse.'); return true; }
  if (def?.kind === 'tap' && owned(S.kitSel)) { notify('Face a grown alder to fix the tap to it.'); return true; }
  if (def?.kind === 'fertilizer' && owned(S.kitSel)) {
    if (!soil) { notify('Fertilizer goes on tilled soil.'); return true; }
    if (soil.crop?.dead) return false;   // farming clears it
    if (soil.fert) { notify(`This soil already has ${PLACEABLES[soil.fert].name.toLowerCase()}.`); return true; }
    if (soil.crop && !def.retain) { notify(`${def.name} goes on before planting.`); return true; }
    S.kit[S.kitSel]--; soil.fert = S.kitSel;
    emit('sfx', 'seed');
    notify(`Spread ${def.name.toLowerCase()}.`);
    changed();
    return true;
  }
  if (soil?.crop) return false;   // farming harvests, clears or ignores it
  if (soil) { notify(mapId === 'farm' ? 'Place it on untilled grass.' : 'Place it on an untilled bed.'); return true; }
  if (reserved(mapId, tx, ty)) { notify('Bram keeps that ground clear for a building.'); return true; }
  if (!owned(S.kitSel)) { announceKit(); return true; }
  if (def.kind === 'tree' && treeNear(mapId, tx, ty)) { notify('Fruit trees need a free tile between them.'); return true; }
  S.kit[S.kitSel]--;
  S.placed[key] = { kind: S.kitSel, item: null, nights: 0 };
  MAPS[mapId].grid[ty][tx] = tileFor(S.placed[key]); written.add(key);
  emit('placed', { map: mapId, x: tx, y: ty, kind: S.kitSel });
  notify(`Placed the ${PLACEABLES[S.kitSel].name}.`);
  changed();
  return true;
});

// Facing a placed object opens it. USE.fixture, the band for things you open.
addInteraction(USE.fixture, ({ tx, ty, tile, mapId }) => {
  if (!canPlaceOn(mapId)) return false;
  const p = placedAt(tx, ty);
  if (!p || (tile !== TILE.placed && !PLACEABLES[p.kind].walk && !hangs(p.kind))) return false;   // 137b: or on a wall
  emit('ui:placed', { x: tx, y: ty });
  return true;
});

// 298: whether a placed object is alight: a lantern after dark, a fire while its machine is at work.
export function alight(p) {
  const d = PLACEABLES[p.kind];
  return d?.glow ? G.S.time >= NIGHT_LIGHTS.from : !!d?.fire && !!p.item && p.nights > 0;
}
// What is alight on this map: [{ x, y (px), fire }]. The light is at its foot, so it throws no shadow of its own.
// systems/nightlights.js lights the ground outdoors and in the greenhouse with them, systems/indoors.js a room.
export function placedLights() {
  const out = [];
  for (const { p, x, y } of placedHere()) {
    if (alight(p)) out.push({ x: x * T + 8, y: y * T + 10, fire: !!PLACEABLES[p.kind].fire });
  }
  return out;
}

// What a kind holds, drawn with it so it is sorted with it (a garden pot's crop): { kind: (c, X, Y, p) }.
export const HOLDS = {};

// What is taller than a farmer's waist goes see-through while it hides one (300: machines and the rest, as statues do).
const WAIST = 20;
function seen(X, foot, tall, reach, draw) {
  if (tall <= WAIST || !views().some((w) => w.map === mapNow() && Math.abs(w.farmer.x - X - 8) < reach && w.farmer.y < foot && w.farmer.y > foot - tall)) return draw;
  return (c) => { c.save(); c.globalAlpha *= SEE_THROUGH; draw(c); c.restore(); };
}

// 299: what the machines in view hold: [{ x (its middle), y (its top), item, ready }]. What is ready always shows, over
// the dark so it is found at night; what is still being made only over the machine the farmer faces.
export function madeCards(who = G.view || G.S) {
  const v = visible(), out = [], f = facingOf(who);
  for (const { p, x, y } of placedHere()) {
    if (!p.item || !MACHINES[p.kind]) continue;
    const X = x * T, Y = y * T, ready = p.nights <= 0;
    if (!(ready || (f.tx === x && f.ty === y)) || X < v.x - T || X > v.x + v.w || Y < v.y || Y > v.y + v.h + EDGE) continue;
    out.push({ x: X + 8, y: Y + 14 - (PLACED_SIZES[p.kind]?.[1] || 14), item: p.item, ready });
  }
  return out;
}
addLayer(1000, (c) => {
  if (G.cut) return;
  const top = visible().y + CARD_ROOM;
  for (const m of madeCards()) {
    const y = Math.max(top, m.y - (m.ready ? Math.floor(performance.now() * motion.speed / 500 + m.x * 0.03) % 2 : 0));
    const hid = views().some((w) => w.map === mapNow() && Math.abs(w.farmer.x - m.x) < 14 && w.farmer.y > y - CARD_ROOM && w.farmer.y - FARMER < y);   // a farmer behind it still shows
    drawMadeCard(c, m.x, y, m.item, hid ? SEE_THROUGH : m.ready ? 1 : 0.7);
  }
});

// 298: what is placed stands: it is sorted with everyone and casts a shadow as big as its art (data/placedSizes.js),
// as a guardian's statue does (143, 297), which is tall enough to go see-through while it hides a farmer.
addEntities(() => {
  const v = visible(), out = [];
  for (const { p, x, y } of placedHere()) {
    const d = PLACEABLES[p.kind];
    if (SELF_DRAWN.has(d.kind)) continue;
    const X = x * T, Y = y * T, foot = Y + 14;
    if (X < v.x - EDGE || X > v.x + v.w + EDGE || Y < v.y - EDGE || Y > v.y + v.h + EDGE) continue;
    if (d.boss) {
      const tall = statueTall(d.boss);
      out.push({ y: foot, shadow: { x: X + 8, y: foot, w: 20, h: tall, a: 1 }, draw: seen(X, foot, tall, 16, (c) => drawStatue(c, X, Y, d.boss)) });
      continue;
    }
    const [w, h] = PLACED_SIZES[p.kind] || [12, 14];
    out.push({ y: foot, shadow: { x: X + 8, y: foot, w, h, a: 1 }, draw: seen(X, foot, h, 12, (c) => { drawPlaced(c, X, Y, p.kind, d.kind === 'machine' ? p : null, alight(p)); HOLDS[p.kind]?.(c, X, Y, p); }) });
  }
  return out;
});
