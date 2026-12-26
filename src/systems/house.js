// Inside the farmhouse: the front door leads in, the bed ends the day, the catalogue lectern sells
// furniture, wallpaper and flooring, and furniture placed from the kit is drawn here. The grid itself
// (rooms from the house upgrade and renovations) is rebuilt by systems/layouts.js.
// G.S.house = { wall, floor, renos: [], catalogue: bool, owned: [kinds] }.
// v331 (roadmap 114): the room sets and the weekly stock. Collector's pieces (stock 'week') are on sale only in the weeks
// they are in weeklyStock(), and a piece once owned (G.S.house.owned, the collection) can be bought again at any time.
// Everything here is worked out from the day, so the stock needs no save data and is the same on every farm.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addLayer, addEntities, addPrompt } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { FURNITURE, WALLPAPERS, FLOORS, DECOR_COST, CATALOGUE_COST, RENOVATIONS, SETS, WEEKLY, turnsOf } from '../data/furniture.js';
import { drawFurniture } from '../render/sprites.js';
import { drawPiece } from '../render/interiors.js';
import { houseFittings, hungOver } from '../data/houseRooms.js';
import { placePlayer, parsePlaceKey, placeKey } from './world.js';
import { reachTiles } from './reach.js';
import { rebuildHouse } from './layouts.js';
import { TILE } from '../data/tiles.js';

const free = () => G.S.house.catalogue;
// v331: the full catalogue makes the pieces always on sale free; collector's pieces keep their price.
export const furniturePrice = (k, S = me()) => (S.house.catalogue && FURNITURE[k].stock !== 'week' ? 0 : FURNITURE[k].cost);

// ---- v331 (roadmap 114): the weekly stock ----
export const COLLECTORS = Object.keys(FURNITURE).filter((k) => FURNITURE[k].stock === 'week');
const WEEKS_PER_ROUND = Math.ceil(COLLECTORS.length / WEEKLY.pieces);
export const weekOf = (day) => Math.floor((day - 1) / WEEKLY.days);
function shuffled(list, seed) {   // the same order for the same seed (a small integer hash, mulberry32)
  let a = (seed * 2654435761) >>> 0;
  const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
// The collector's pieces on sale on a day. The pieces are dealt in rounds of WEEKS_PER_ROUND weeks, each round a new
// order, so every one comes round once a round and none twice.
export function weeklyStock(day) {
  const w = weekOf(day), round = Math.floor(w / WEEKS_PER_ROUND), at = (w % WEEKS_PER_ROUND) * WEEKLY.pieces;
  return shuffled(COLLECTORS, round + 1).slice(at, at + WEEKLY.pieces);
}
export const stockDaysLeft = (day) => WEEKLY.days - ((day - 1) % WEEKLY.days);
// Whether a piece can be bought today: always-on-sale pieces, this week's stock, and anything already collected.
export const onSale = (k, S = me()) => !!FURNITURE[k] && (FURNITURE[k].stock !== 'week' || S.house.owned.includes(k) || weeklyStock(S.day).includes(k));

// ---- v331: the collection ----
export const setPieces = (set) => Object.keys(FURNITURE).filter((k) => FURNITURE[k].set === set);
export const setOwned = (set, S = me()) => setPieces(set).filter((k) => S.house.owned.includes(k)).length;
export const collected = (S = me()) => ({ owned: S.house.owned.filter((k) => FURNITURE[k]).length, total: Object.keys(FURNITURE).length });

export function enterHouse() {
  placePlayer('house', 11, 11, 'up');
  G.swing = null;
  emit('map:changed', 'house');
  notify(MAPS.house.name);
  changed();
}

export function buyFurniture(k) {
  const S = me(), cost = FURNITURE[k] ? furniturePrice(k) : Infinity;
  if (S.gold < cost || !onSale(k)) return false;
  S.gold -= cost; S.kit[k] = (S.kit[k] || 0) + 1; S.kitSel = k;
  emit('sfx', 'coin');
  notify(`${FURNITURE[k].name} is in your kit (slot 7). Face the floor and press Use to place it.`);
  if (!S.house.owned.includes(k)) {   // v331: a new piece for the collection
    S.house.owned.push(k);
    const set = FURNITURE[k].set;
    if (SETS[set] && setOwned(set) === setPieces(set).length) { notify(`You have the whole ${SETS[set].name} set.`); emit('set:done', set); }
    emit('furniture:collected', k);
  }
  changed();
  return true;
}

// part: 'wall' or 'floor'.
export function setDecor(part, i) {
  const S = me(), list = part === 'wall' ? WALLPAPERS : FLOORS, cost = free() ? 0 : DECOR_COST;
  if (!list[i] || S.house[part] === i || S.gold < cost) return false;
  S.gold -= cost; S.house[part] = i;
  rebuildHouse(true);
  emit('sfx', 'coin');
  changed();
  return true;
}

export function buyCatalogue() {
  const S = me();
  if (S.house.catalogue || S.gold < CATALOGUE_COST) return false;
  S.gold -= CATALOGUE_COST; S.house.catalogue = true;
  emit('sfx', 'coin');
  notify('The full catalogue is yours: furniture (but the collector\'s pieces), wallpaper and flooring are free from now on.');
  changed();
  return true;
}

export function buyRenovation(k) {
  const S = me(), r = RENOVATIONS[k];
  if (!r || S.house.renos.includes(k) || S.gold < r.cost) return false;
  if (r.tier && (S.upgrades?.house || 0) < r.tier) { notify(`Bram needs the kitchen built before the ${r.name.toLowerCase()}.`); return false; }   // v173
  S.gold -= r.cost; S.house.renos.push(k);
  rebuildHouse(true);
  notify(`Bram did the ${r.name.toLowerCase()} while you were out.`);
  emit('renovated', k);   // 137a: news for the neighbours (systems/news.js)
  changed();
  return true;
}

on('upgraded', (key) => { if (key === 'house') rebuildHouse(true); });

const LINES = {
  [TILE.crib]: 'An empty crib, freshly painted.',
  [TILE.casks]: 'Old oak casks, waiting for something worth ageing.',
};
// USE.building, with the farm's door, stall and bin.
addInteraction(USE.building, ({ tile, mapId }) => {
  if (tile === TILE.houseDoor && mapId === 'farm') { enterHouse(); return true; }
  if (mapId !== 'house') return false;
  if (tile === TILE.bed) { emit('ui:sleep'); return true; }
  if (tile === TILE.catalogue) { emit('ui:catalogue'); return true; }
  if (LINES[tile]) { notify(LINES[tile]); return true; }
  return false;
});

// 313: what is built in (the kitchen, the dining table, the crib...), as the neighbours' pieces: sorted with whoever is in the
// room. A baby's own picture has the crib in it and covers this one (systems/family.js).
const fittings = () => (mapNow() !== 'house' ? [] : houseFittings(MAPS.house.grid));
addLayer(9, (c) => { for (const p of fittings()) if (p.wall) drawPiece(c, p); });
addEntities(() => fittings().filter((p) => !p.wall).map((p) => ({ y: (p.y + p.h) * T - 3, draw: (c) => drawPiece(c, p) })));

const inHouse = () => Object.entries(G.S.placed).map(([k, p]) => ({ p, ...parsePlaceKey(k) })).filter((e) => e.map === mapNow() && (e.map === 'house' || e.map === 'shed' || e.map === 'attic') && FURNITURE[e.p.kind]);   // v30: the shed takes furniture too
addLayer(9, (c) => { for (const e of inHouse()) if (FURNITURE[e.p.kind].walk || FURNITURE[e.p.kind].wall) drawFurniture(c, e.x * T, e.y * T - (FURNITURE[e.p.kind].wall ? hungOver(MAPS[e.map].grid, e.x, e.y) : 0), FURNITURE[e.p.kind], e.p.rot); });   // 137b: and what hangs on the walls
addEntities(() => inHouse().filter((e) => !FURNITURE[e.p.kind].walk && !FURNITURE[e.p.kind].wall).map((e) => ({ y: (e.y + 1) * T - 3, draw: (c) => drawFurniture(c, e.x * T, e.y * T, FURNITURE[e.p.kind], e.p.rot) })));

// v99: turns a piece of furniture the player placed (p.rot, 0 when missing). Only G.S.placed: a neighbour's rooms never turn.
export function turnFurniture(tx, ty, mapId = mapNow(), to = null) {
  const p = G.S.placed[placeKey(mapId, tx, ty)], n = p && FURNITURE[p.kind] ? turnsOf(p.kind) : 0;
  if (!n) return false;
  if (n === 1) { notify(`The ${FURNITURE[p.kind].name.toLowerCase()} looks the same from every side.`); return false; }
  const from = p.rot || 0;
  p.rot = to ?? (from + 1) % n;
  if (!p.rot) delete p.rot;
  if (to === null) emit('turned', { map: mapId, x: tx, y: ty, from });
  emit('sfx', 'place');
  changed();
  return true;
}
export const canTurn = (tx, ty) => turnsOf(G.S.placed[placeKey(mapNow(), tx, ty)]?.kind) > 1;
// The R key: the furniture you face.
export function turnFacing() {
  const f = reachTiles().find((q) => FURNITURE[G.S.placed[placeKey(mapNow(), q.tx, q.ty)]?.kind]);   // v306: the nearest in reach
  if (G.lock || !f) { notify('Face a piece of your furniture to turn it.'); return false; }
  return turnFurniture(f.tx, f.ty);
}

addPrompt(USE.building, ({ tile, mapId }) => {   // v112: the HUD's prompt
  if (tile === TILE.houseDoor && mapId === 'farm') return 'Go inside';
  if (mapId !== 'house') return null;
  return { Z: 'Sleep', l: 'Browse the catalogue' }[tile] || (LINES[tile] ? 'Look' : null);
});
