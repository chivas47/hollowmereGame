// Giant crops. Each night a ripe 3x3 block of a giant crop (data/crops.js giant: true) on the farm can
// merge into one giant crop. It stays through season changes until chopped with the hoe, pickaxe or sword.
// G.S.giants: "x,y" of the top-left tile -> crop type. The soil underneath stays tilled; the 9 tiles
// get a solid 'Y' in the farm grid at runtime, like placed objects.
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addEntities } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { CROPS, GIANT } from '../data/crops.js';
import { ITEMS } from '../data/items.js';
import { drawGiant } from '../render/sprites.js';
import { useEnergy } from './world.js';
import { swingAt } from './effects.js';
import { addItem } from './quality.js';
import { casterOf } from './castshadows.js';   // roadmap 179: the shadow under it
import { TILE } from '../data/tiles.js';

const BLOCK = [0, 1, 2].flatMap((dy) => [0, 1, 2].map((dx) => [dx, dy]));
const tiles = (k) => { const [x, y] = k.split(',').map(Number); return BLOCK.map(([dx, dy]) => [x + dx, y + dy]); };
const mark = (k, t) => tiles(k).forEach(([x, y]) => { MAPS.farm.grid[y][x] = t; });
const written = new Set();
function syncGrid() {
  written.forEach((k) => mark(k, TILE.grass)); written.clear();
  for (const k of Object.keys(G.S.giants)) { mark(k, TILE.placed); written.add(k); }
}
on('game:reset', () => { written.forEach((k) => mark(k, TILE.grass)); written.clear(); });
on('game:loaded', syncGrid);

const ripe = (s, type) => s?.crop && !s.crop.dead && s.crop.type === type && s.crop.age >= (s.crop.need || CROPS[type].days);

// The giant covering (x, y), as its top-left key, or null.
export function giantAt(x, y) {
  for (const k of Object.keys(G.S.giants)) {
    const [gx, gy] = k.split(',').map(Number);
    if (x >= gx && x < gx + 3 && y >= gy && y < gy + 3) return k;
  }
  return null;
}

// After the night's growth (farming.js grows on day:end) and the season's withering.
on('day:start', (report) => {
  const soil = G.S.soil;
  let made = 0;
  for (const [k, s] of Object.entries(soil)) {
    const type = s.crop?.type;
    if (!CROPS[type]?.giant || !ripe(s, type)) continue;
    const [x, y] = k.split(',').map(Number);
    if (!BLOCK.every(([dx, dy]) => ripe(soil[`${x + dx},${y + dy}`], type)) || Math.random() >= GIANT.chance) continue;
    BLOCK.forEach(([dx, dy]) => { soil[`${x + dx},${y + dy}`].crop = null; });
    G.S.giants[k] = type; mark(k, TILE.placed); written.add(k); made++;
  }
  report.giants = made;
});

// USE.gather: above the sword (weapon), so any tool aimed at a giant reaches it.
addInteraction(USE.gather, ({ tx, ty, mapId, item }) => {
  if (mapId !== 'farm') return false;
  const k = giantAt(tx, ty);
  if (!k) return false;
  const type = G.S.giants[k], name = ITEMS[type].name.toLowerCase();
  if (item === 'item') return false;   // v300: food in an item slot is eaten instead
  if (!['hoe', 'pick', 'sword'].includes(item)) { notify(`A giant ${name}! Chop it with the hoe, pickaxe or sword.`); return true; }
  if (!useEnergy(GIANT.energy)) return true;
  swingAt(tx, ty, 'hoe', () => {   // v425: it falls as the blade lands
    if (G.S.giants[k] !== type) return;
    const n = GIANT.min + Math.floor(Math.random() * (GIANT.max - GIANT.min + 1));
    delete G.S.giants[k]; mark(k, TILE.grass); written.delete(k);
    addItem(type, n);
    notify(`Chopped the giant ${name}: ${ITEMS[type].name} x${n}.`);
    emit('gather', { skill: 'farming', item: type, n, xp: Math.max(3, Math.round(ITEMS[type].sell / 10)) * 3 });
    changed();
  });
  return true;
});

addEntities(() => (mapNow() !== 'farm' ? [] : Object.entries(G.S.giants).map(([k, type]) => {
  const [x, y] = k.split(',').map(Number);
  return { y: (y + 3) * T - 1, shadow: casterOf('giant', x * T, y * T), draw: (c) => drawGiant(c, x * T, y * T, type) };
})));
