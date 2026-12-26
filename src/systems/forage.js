// Daily forage in the wilds. Each spot picks at random among the season's items.
import { G, mapNow } from '../core/game.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addLayer, addPrompt } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { today } from '../core/time.js';
import { tileOfKey } from '../core/tilekey.js';
import { FORAGE, FORAGE_PER_DAY, WILD_WEEDS } from '../data/forage.js';
import { MIST } from '../data/weather.js';
import { MAPS, SOLID } from '../data/maps.js';
import { rewrite } from './world.js';
import { PROP_TILES } from '../data/scenery.js';
import { NPCS } from '../data/npcs.js';
import { scheduleFor } from '../data/schedules.js';
import { drawForage, drawDebris } from '../render/sprites.js';
import { SEASON_WASH } from '../data/sprites.js';
import { addItem, rollSkillQuality } from './quality.js';
import { skillLevel } from './skills.js';
import { has } from './professions.js';
import { luck } from './buffs.js';
import { TILE } from '../data/tiles.js';

export const AREA = 'wilds';

export function spawnForage() {
  const grid = MAPS[AREA].grid, season = today().season;
  const pool = Object.keys(FORAGE).filter((k) => FORAGE[k].season === season && !FORAGE[k].area);   // v43: area forage grows elsewhere
  const out = [], lilies = G.S.weather === 'mist' ? MIST.lilies : 0;   // Silvermist days add mist lilies
  const spots = FORAGE_PER_DAY + lilies + (has('tracker') ? 2 : 0);   // v34: tracker
  for (let guard = 0; pool.length && out.length < spots && guard < 600; guard++) {
    const x = 1 + (Math.random() * (grid[0].length - 2) | 0), y = 1 + (Math.random() * (grid.length - 2) | 0);
    if (grid[y][x] !== TILE.grass || out.some((f) => f.x === x && f.y === y)) continue;
    out.push({ x, y, type: out.length < lilies ? 'mistlily' : pool[Math.random() * pool.length | 0] });
  }
  G.S.forage = out; G.S.forageDay = G.S.day;
  // v33: a few weeds to cut for fiber, on grass the forage left free.
  const weeds = [];
  for (let guard = 0; weeds.length < WILD_WEEDS.perDay && guard < 600; guard++) {
    const x = 1 + (Math.random() * (grid[0].length - 2) | 0), y = 1 + (Math.random() * (grid.length - 2) | 0);
    if (out.some((f) => f.x === x && f.y === y) || !weedMayGrow(x, y, weeds)) continue;
    weeds.push({ x, y });
  }
  G.S.wildWeeds = weeds;
  markWeeds();
}

// ---- Wild weeds are solid ----
// Fix (weeds walked through): the Wilds' weeds were only drawn, so you walked through them, unlike the farm's
// (systems/clearing.js). Each standing weed now writes a solid 'Y' into the Wilds grid, as the grove's stumps do,
// and gives the tile back when cut or when the next day's weeds grow.
const marked = new Set();
function unmarkWeeds() {
  const g = MAPS[AREA].grid;
  marked.forEach((k) => { const [x, y] = k.split(',').map(Number); if (g[y]?.[x] === TILE.placed) g[y][x] = TILE.grass; });
  marked.clear();
}
function markWeeds() { rewrite(AREA, layMarks); }
function layMarks() {
  unmarkWeeds();
  const g = MAPS[AREA].grid;
  for (const w of G.S.wildWeeds || []) if (g[w.y]?.[w.x] === TILE.grass) { g[w.y][w.x] = TILE.placed; marked.add(`${w.x},${w.y}`); }
}

// A solid weed may not grow where it would get in anyone's way: not on a neighbour's spot, not beside anything but
// open grass and scenery (so never beside a path, an exit, a door, a building or something you placed, like the two
// tiles either side of the Hollow's mouth path), and never where it would cut any open ground off from the exits.
const BESIDE_OK = new Set([TILE.grass, TILE.tree, TILE.rock, TILE.water, ...Object.values(PROP_TILES)]);
let spots = null;   // neighbours' spots in the Wilds over a year of schedules, worked out once
function npcSpots() {
  if (spots) return spots;
  spots = new Set();
  for (const def of NPCS) for (let day = 1; day <= 112; day++) for (const b of scheduleFor(def, day)) if (b.map === AREA) for (const [x, y] of b.path) spots.add(`${x},${y}`);
  return spots;
}
// How many open tiles the Wilds' exits reach with these weeds standing (the grid with no weeds marked).
function reachable(g, weeds) {
  const w = g[0].length, seen = new Uint8Array(w * g.length), q = [];   // 307: 1 where walked, or never to be
  let n = 0;
  g.forEach((row, y) => row.forEach((t, x) => { if (t === TILE.exit) { q.push(y * w + x); seen[y * w + x] = 1; n++; } else if (SOLID.has(t)) seen[y * w + x] = 1; }));
  for (const k of marked) { const [x, y] = tileOfKey(k); seen[y * w + x] = 0; }
  for (const { x, y } of weeds) if (!seen[y * w + x]) seen[y * w + x] = 1;
  const go = (k) => { if (!seen[k]) { seen[k] = 1; n++; q.push(k); } };
  for (let i = 0; i < q.length; i++) {
    const k = q[i], x = k % w;
    if (x < w - 1) go(k + 1);
    if (x) go(k - 1);
    if (k + w < seen.length) go(k + w);
    if (k >= w) go(k - w);
  }
  return n;
}
export function weedMayGrow(x, y, weeds = []) {
  const g = MAPS[AREA].grid, k = `${x},${y}`;
  if ((g[y]?.[x] !== TILE.grass && !marked.has(k)) || weeds.some((w) => w.x === x && w.y === y) || npcSpots().has(k)) return false;
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const t = g[y + b]?.[x + a];
    if (!BESIDE_OK.has(t) && !marked.has(`${x + a},${y + b}`)) return false;
  }
  return reachable(g, [...weeds, { x, y }]) === reachable(g, weeds) - 1;
}

// Cutting a weed in the Wilds: any tool, no energy (like the sword on farm weeds).
export function cutWildWeed(x, y) {
  const i = (G.S.wildWeeds || []).findIndex((w) => w.x === x && w.y === y);
  if (i < 0) return false;
  G.S.wildWeeds.splice(i, 1);
  markWeeds();   // the tile opens again
  addItem('fiber', WILD_WEEDS.fiber);
  emit('gather', { skill: 'foraging', xp: 1 });
  changed();
  return true;
}

on('day:start', spawnForage);
on('game:loaded', () => {
  if (G.S.forageDay !== G.S.day) return spawnForage();
  // Weeds saved before they were solid may stand where a weed may no longer grow (beside a path, sealing a gap): they go.
  unmarkWeeds();
  const kept = [];
  for (const w of G.S.wildWeeds || []) if (weedMayGrow(w.x, w.y, kept)) kept.push(w);
  G.S.wildWeeds = kept;
  markWeeds();
});

// Picking up forage. USE.gather: above the sword (weapon), so a weapon in hand picks a wild plant up instead of swinging at it.
addInteraction(USE.gather, ({ tx, ty, mapId }) => {
  if (mapId !== AREA) return false;
  const i = G.S.forage.findIndex((f) => f.x === tx && f.y === ty);
  if (i < 0) return false;
  const f = G.S.forage[i];
  addItem(f.type, (has('gatherer') && Math.random() < 0.2) || Math.random() < luck() ? 2 : 1,   // v35: a lucky day can double forage
    has('botanist') ? 3 : rollSkillQuality(skillLevel('foraging'))); G.S.forage.splice(i, 1);   // v34: gatherer, botanist
  notify(`Found a ${FORAGE[f.type].name}.`);
  emit('gather', { skill: 'foraging', item: f.type, xp: 5 });
  changed();
  return true;
});
addInteraction(USE.noSoil, ({ tile, mapId, item }) => {
  if (mapId === AREA && tile === TILE.grass && item === 'hoe') { notify('The ground here is too rooty to farm.'); return true; }
  return false;
});

// USE.weed: above the sword (weapon), so any tool cuts a weed in the Wilds.
addInteraction(USE.weed, ({ tx, ty, mapId, item }) => {
  if (mapId !== AREA || !['hoe', 'sword', 'axe', 'pick'].includes(item) || !cutWildWeed(tx, ty)) return false;
  notify('Cut the weeds: +1 fiber.');
  return true;
});

addLayer(10, (c) => { if (mapNow() === AREA) { (G.S.wildWeeds || []).forEach((w) => drawDebris(c, w.x * 16, w.y * 16, 'weeds', SEASON_WASH.weeds[today().season])); G.S.forage.forEach((f) => drawForage(c, f)); } });

addPrompt(USE.gather, ({ tx, ty, mapId }) => {   // v112: the HUD's prompt
  const f = mapId === AREA && G.S.forage.find((q) => q.x === tx && q.y === ty);
  return f ? `Pick up ${FORAGE[f.type].name}` : null;
});
