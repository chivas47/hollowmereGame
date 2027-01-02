// Map queries and player placement. Pure helpers, no registration.
import { parsePlaceKey } from '../core/tilekey.js';
import { value } from './status/index.js';
import { G, mapNow, me } from '../core/game.js';
import { T, DIRS } from '../core/constants.js';
import { emit, notify, retile } from '../core/events.js';
import { MAPS, SOLID } from '../data/maps.js';
import { HOUSE_BEDS } from '../data/homes.js';
import { slotKind } from '../data/hotbar.js';
import { settle } from '../core/landing.js';
import { TILE } from '../data/tiles.js';
import { perView } from '../render/views.js';

export const currentMap = () => MAPS[mapNow()];

// v138 (item 73c): each farmer carries their own map: you G.S.map, the second farmer G.P2.map. These are the
// maps someone stands on, which systems keep live; mover() says who a map:changed is for (the second farmer's
// own Use runs with G.partnerActing set, systems/partner.js).
export const farmerMaps = () => new Set([G.S.map, G.P2?.map].filter(Boolean));
export const occupied = (mapId) => farmerMaps().has(mapId);
// 452: the farmers standing on a map.
export const farmersOn = (mapId) => [G.S, G.P2].filter((f) => f && (f.map ?? mapNow()) === mapId);
export const mover = () => (G.partnerActing ? 'p2' : 'you');

export function tileAt(x, y, mapId = mapNow()) {
  const g = MAPS[mapId].grid;
  return g[y] && g[y][x];
}

export function solidAt(px, py, mapId = mapNow()) {
  const t = tileAt(Math.floor(px / T), Math.floor(py / T), mapId);
  return !t || SOLID.has(t);
}

// v73: collision. The player is an axis-aligned box at the feet (10 px wide, 6 px tall), swept
// against the tile grid one axis at a time. A blocked move stops flush against the wall instead of
// being dropped, a walk into a corner is nudged around it, and a solid tile the box already
// overlaps (something placed or spawned underneath you) never blocks, so you can always walk out.
export const BOX = { l: 5, r: 5, t: 4, b: 2 };
export const CREATURE_BOX = { l: 6, r: 6, t: 3, b: 1 };   // a creature's: 282, 12 px wide (was 8, half of what a slime is drawn, so its side lay over the wall); still fits a gap one tile wide
export const GUARDIAN_BOX = { l: 4, r: 4, t: 3, b: 1 };   // 282: a guardian's stays narrow: its rush clips fewer corners, which its room's fight is tuned to (tools/lair_duel.mjs)
export const boxOf = (m) => (m.boss ? GUARDIAN_BOX : CREATURE_BOX);
const SUB = 4;     // longest sub-step in px, so a slow frame or the horse cannot skip a wall
const NUDGE = 6;   // how far off a corner the player still slides around it

const span = (lo, hi) => [Math.floor(lo / T), Math.ceil(hi / T) - 1];
function solidTiles(x, y, box = BOX, mapId = mapNow()) {
  const [x0, x1] = span(x - box.l, x + box.r), [y0, y1] = span(y - box.t, y + box.b), out = [];
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { const t = tileAt(tx, ty, mapId); if (!t || SOLID.has(t)) out.push(`${tx},${ty}`); }
  return out;
}
const hits = (x, y, box, skip, mapId) => solidTiles(x, y, box, mapId).some((k) => !skip.has(k));

export function blocked(x, y, box = BOX, mapId = mapNow()) { return solidTiles(x, y, box, mapId).length > 0; }

// 282: the nearest place to (x, y) where a box overlaps nothing solid: inside the nearest open tile within `r` tiles, or
// null. What spawns or is left overlapping a wall goes here, since moveBox lets whatever overlaps a tile walk through it.
export function nearestOpen(x, y, box = CREATURE_BOX, mapId = mapNow(), r = 2) {
  if (!blocked(x, y, box, mapId)) return { x, y };
  const cx = Math.floor(x / T), cy = Math.floor((y - 1) / T);
  let best = null, least = Infinity;
  for (let ty = cy - r; ty <= cy + r; ty++) for (let tx = cx - r; tx <= cx + r; tx++) {
    const t = tileAt(tx, ty, mapId);
    if (!t || SOLID.has(t)) continue;
    const px = Math.max(tx * T + box.l, Math.min((tx + 1) * T - box.r, x)), py = Math.max(ty * T + box.t, Math.min((ty + 1) * T - box.b, y)), d = Math.hypot(px - x, py - y);
    if (d < least) { least = d; best = { x: px, y: py }; }
  }
  return best;
}

// 304: a farmer saved where a map has since grown solid, shut in on every side, is set down in the nearest open tile
// (main.js, once everything a load puts on the maps stands). One who can still step out is left where they are.
export function freeShutIn(p) {
  if (!MAPS[p?.map] || !Number.isFinite(p.x) || !blocked(p.x, p.y, BOX, p.map)) return false;
  const { tx, ty } = tileOf(p.x, p.y), open = (x, y) => { const t = tileAt(x, y, p.map); return !!t && !SOLID.has(t); };
  if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => open(tx + a, ty + b))) return false;
  const to = nearestOpen(p.x, p.y, BOX, p.map, 6);
  if (to) Object.assign(p, to);
  return !!to;
}

// Moves pos ({x, y}, on mapId: its own map if it has one, v138, else yours) by (dx, dy) with sliding; returns which axes hit something.
export function moveBox(pos, dx, dy, box = BOX, mapId = pos.map || mapNow()) {
  const skip = new Set(solidTiles(pos.x, pos.y, box, mapId));
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / SUB));
  const hit = { x: false, y: false };
  for (let i = 0; i < n; i++) {
    if (dx) hit.x = axis(pos, 'x', dx / n, dy === 0, box, skip, mapId) || hit.x;
    if (dy) hit.y = axis(pos, 'y', dy / n, dx === 0, box, skip, mapId) || hit.y;
  }
  return hit;
}

function axis(pos, a, d, nudge, box, skip, mapId) {
  const b = a === 'x' ? 'y' : 'x', at = (p, q) => (a === 'x' ? hits(p, q, box, skip, mapId) : hits(q, p, box, skip, mapId));
  const next = pos[a] + d;
  if (!at(next, pos[b])) { pos[a] = next; return false; }
  // Flush against the wall: the box edge on the tile boundary it was about to cross.
  const flush = d > 0 ? Math.floor((next + (a === 'x' ? box.r : box.b)) / T) * T - (a === 'x' ? box.r : box.b)
    : Math.ceil((next - (a === 'x' ? box.l : box.t)) / T) * T + (a === 'x' ? box.l : box.t);
  if (d > 0 ? flush > pos[a] : flush < pos[a]) pos[a] = flush;
  if (!nudge) return true;
  // Corner slide: a free lane within NUDGE px to one side, the nearest first.
  for (let o = 1; o <= NUDGE; o++) for (const s of [-1, 1]) {
    const q = pos[b] + s * o;
    if (!at(pos[a] + d, q)) {
      const step = s * Math.min(Math.abs(d), o);
      if (!at(pos[a], pos[b] + step)) pos[b] += step;
      return true;
    }
  }
  return true;
}

// 312: how a system sets a map's tiles from the save: fn writes them all, as they should be now, and only the tiles that
// came out different are painted again (none, most days). Saying world:changed instead throws the map's whole picture
// away, up to half a second to paint again on a phone. ids: the maps fn writes on (one or a list). For tiles only: what
// else changes a picture (its objects, a map of another size) still says world:changed.
export function rewrite(ids, fn) {
  const maps = [].concat(ids), was = maps.map((id) => MAPS[id].grid.map((row) => [...row]));
  fn();
  maps.forEach((id, i) => {
    const grid = MAPS[id].grid, old = was[i], cells = [];
    grid.forEach((row, y) => row.forEach((t, x) => { if (t !== old[y]?.[x]) cells.push([x, y]); }));
    if (cells.length * 4 > grid.length * grid[0].length) emit('world:changed', id);   // nearly all of it (another hall): whole is quicker
    else retile(id, cells);
  });
}

export const tileOf = (px, py) => ({ tx: Math.floor(px / T), ty: Math.floor((py - 2) / T) });
export const playerTile = () => tileOf(me().x, me().y);

export function facing() {
  const [a, b] = DIRS[me().dir], p = playerTile();
  return { tx: p.tx + a, ty: p.ty + b };
}

// The bed a farmer lies in (they wait in it facing it: systems/partner.js G.bed): its head tile, or null.
export function bedOf(p) {
  const g = MAPS[p.map].grid, { tx, ty } = facingOf(p, true);
  if (p.map !== 'house' || g[ty]?.[tx] !== TILE.bed) return null;
  let y = ty; while (g[y - 1]?.[tx] === TILE.bed) y--;
  const t = MAPS.house.theirs;
  return t && t.x === tx && t.y === y ? { x: HOUSE_BEDS.yours[0], y: HOUSE_BEDS.yours[1] } : { x: tx, y };   // 463: not on top of your spouse
}

// The tile the farmer a view follows is facing (bare: by their feet alone, not the tile Use would reach).
export function facingOf(p, bare = false) {
  if (p === G.S && !bare) return G.target || facing();   // v306: the tile Use would reach (systems/reach.js)
  const [dx, dy] = DIRS[p.dir];
  return { tx: Math.floor(p.x / T) + dx, ty: Math.floor((p.y - 2) / T) + dy };
}

export function placePlayer(mapId, x, y, dir) {
  settle(mover());   // v425: a swing under way lands where it was swung (core/landing.js)
  Object.assign(me(), { map: mapId, x: x * T + 8, y: y * T + 12, dir });
}

// Maps with soil. Farm keys stay plain "x,y" so older saves keep working.
export const soilOf = (mapId) => (mapId === 'farm' ? G.S.soil : mapId === 'greenhouse' ? G.S.greenSoil : mapId === 'island' ? G.S.islandSoil : null);   // v65: the island farm
// 433: a hoe held over open grass that could be tilled. Whoever stands there is still talked to or petted first, but once
// they have had their pat today the hoe does its work, so a pet that stays put never stops a field being dug.
export const breaksGround = ({ tx, ty, tile, mapId, item }) => tile === TILE.grass && item === 'hoe' && !!soilOf(mapId) && !soilOf(mapId)[`${tx},${ty}`];
// A hoe, the can or seeds held over tilled soil: the tool is used there, so a neighbour, the pet or an animal standing
// on hoed ground does not take the press (on grass, or with anything else in hand, they are talked to or petted).
export const tendsSoil = ({ tx, ty, tile, mapId, item }) => tile === TILE.grass && (item === 'hoe' || item === 'can' || item === 'seeds') && !!soilOf(mapId)?.[`${tx},${ty}`];
// 364: what is placed on a map: [{ k (its key), p, map, x, y }], in the order it was placed. placedHere(): on the map being
// drawn, gathered once a view (render/views.js perView): whoever draws or lights placed things reads this list.
export function placedOn(mapId, placed = G.S.placed) {
  const out = [];
  for (const k in placed) { const at = parsePlaceKey(k); if (at.map === mapId) out.push({ k, p: placed[k], map: at.map, x: at.x, y: at.y }); }
  return out;
}
export const placedHere = perView(() => placedOn(mapNow()));

export function useEnergy(n) {
  if (G.S.toolEnch?.[slotKind(me())] === 'efficient') return true;   // v39: an efficient tool uses no energy
  if (n > 0) n = Math.max(1, Math.round(n * value('energyCost')));   // v397: overheated (a free action stays free)
  if (me().energy < n) { notify('You are too tired. Head to bed.'); return false; }
  me().energy -= n;
  return true;
}
