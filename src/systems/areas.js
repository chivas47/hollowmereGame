// New areas, part 1 (v43): Saltreach Beach south of the village and Brackenwood south of the farm.
// Each has its own daily forage (data/forage.js items with area), kept in G.S.areaForage[map]; their water holds
// sea and river fish (systems/fishing.js WATERS).
import { visitorGround } from '../data/market.js';
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addLayer, addEntities, addPrompt } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { today } from '../core/time.js';
import { MAPS } from '../data/maps.js';
import { FORAGE } from '../data/forage.js';
import { TIDE, ROCKPOOL } from '../data/beach.js';
import { shellTideOn } from '../data/traditions.js';
import { drawForage, drawForageArt } from '../render/sprites.js';
import { addItem, rollSkillQuality } from './quality.js';
import { skillLevel } from './skills.js';
import { has } from './professions.js';
import { luck } from './buffs.js';
import { TILE, SOLID } from '../data/tiles.js';

// ground: the tile forage grows on; perDay: spots each morning (362: Stardew's 1 to 4 a map; the wide maps lay more).
export const AREAS = { beach: { ground: TILE.sand, perDay: 2 }, forest: { ground: TILE.grass, perDay: 3 }, mountain: { ground: TILE.grass, perDay: 2 }, grove: { ground: TILE.grass, perDay: 2 }, railway: { ground: TILE.grass, perDay: 2 },
  desert: { ground: TILE.grass, perDay: 4 },   // 276: open sand is its plain ground
  briarwild: { ground: TILE.grass, perDay: 3, from: 'forest' },   // 203
  island: { ground: TILE.grass, perDay: 4, from: 'island', x: 23 },   // 274: x: from this column on (the landing is the farm's)
  gloamwood: { ground: TILE.grass, perDay: 2, from: 'forest' }, tangle: { ground: TILE.grass, perDay: 2, from: 'forest' } };   // v303: Brackenwood's finds (from: whose pool)   // v45: the grove and the railway   // v44: the mountain

// 211: what the sea leaves on the beach besides (data/beach.js TIDE, ROCKPOOL; data/traditions.js SHELL_TIDE). Adds to out.
function washUp(out) {
  const grid = MAPS.beach.grid, any = (list) => list[Math.floor(Math.random() * list.length)];
  const sand = [], sea = (x, y) => { for (let dy = -TIDE.near; dy <= TIDE.near; dy++) for (let dx = -TIDE.near; dx <= TIDE.near; dx++) if (grid[y + dy]?.[x + dx] === TILE.water) return true; return false; };
  grid.forEach((row, y) => row.forEach((t, x) => { if (t === AREAS.beach.ground) sand.push([x, y]); }));
  const lay = (spots, types) => {
    const free = spots.filter(([x, y]) => !out.some((f) => f.x === x && f.y === y));
    for (const type of types) { if (!free.length) return; const [[x, y]] = free.splice(Math.floor(Math.random() * free.length), 1); out.push({ x, y, type }); }
  };
  const tide = Object.keys(FORAGE).filter((k) => FORAGE[k].tide), extra = shellTideOn(today());
  lay(sand.filter(([x, y]) => x >= TIDE.from && sea(x, y)), Array.from({ length: TIDE.perDay }, () => any(tide)));
  if (extra) lay(sand, [extra.rare, ...Array.from({ length: extra.more }, () => any(extra.pool))]);
  out.push({ x: ROCKPOOL.x, y: ROCKPOOL.y, type: any(ROCKPOOL.catch), pool: true });
}

export function spawnAreaForage() {
  const S = me(), season = today().season;
  S.areaForage = {};
  for (const [map, a] of Object.entries(AREAS)) {
    const grid = MAPS[map].grid, pool = Object.keys(FORAGE).filter((k) => FORAGE[k].area === (a.from || map) && !FORAGE[k].tide && (FORAGE[k].season === season || FORAGE[k].season === 'all'));
    const out = [], n = a.perDay + (has('tracker') ? 1 : 0);
    for (let guard = 0; pool.length && out.length < n && guard < 600; guard++) {
      const x = 1 + Math.floor(Math.random() * (grid[0].length - 2)), y = 1 + Math.floor(Math.random() * (grid.length - 2));
      if (grid[y][x] !== a.ground || x < (a.x || 0) || visitorGround(map, x, y) || out.some((f) => f.x === x && f.y === y)) continue;
      out.push({ x, y, type: pool[Math.floor(Math.random() * pool.length)] });
    }
    if (map === 'beach') washUp(out);
    S.areaForage[map] = out;
  }
  S.areaForageDay = S.day;
}
on('day:start', spawnAreaForage);
on('game:loaded', () => {
  const S = me();
  if (S.areaForageDay !== S.day || !S.areaForage) spawnAreaForage();
  for (const [map, list] of Object.entries(S.areaForage)) S.areaForage[map] = list.filter((f) => f.pool || !visitorGround(map, f.x, f.y) && !SOLID.has(MAPS[map]?.grid[f.y]?.[f.x]));   // 304: what lay where rock stands now; 338: or where a visitor's wagon does
  // v43: the farm's new path south: soil or debris left on its tile from before goes.
  delete S.soil?.['10,14']; if (S.debris) delete S.debris['10,14'];
});

export function pickAreaForage(map, x, y) {
  const list = G.S.areaForage?.[map], i = list ? list.findIndex((f) => f.x === x && f.y === y) : -1;
  if (i < 0) return false;
  const f = list[i];
  addItem(f.type, (has('gatherer') && Math.random() < 0.2) || Math.random() < luck() ? 2 : 1, has('botanist') ? 3 : rollSkillQuality(skillLevel('foraging')));
  list.splice(i, 1);
  notify(`${f.pool ? 'In the rock pool, under a ledge:' : 'Found'} ${FORAGE[f.type].name.toLowerCase()}.`);
  emit('gather', { skill: 'foraging', item: f.type, xp: 5 });
  changed();
  return true;
}

addInteraction(USE.gather, ({ tx, ty, mapId }) => !!AREAS[mapId] && pickAreaForage(mapId, tx, ty));   // 59: above the sword (weapon), so a weapon in hand picks forage up
addLayer(10, (c) => { const list = G.S.areaForage?.[mapNow()]; if (list) list.forEach((f) => { if (!f.pool) drawForage(c, f); }); });

// 211: the rock pool's catch, above the sight itself (ownUse), from either of its tiles; then the pool reads as it did.
const inPool = () => G.S.areaForage?.beach?.find((f) => f.pool);
const atPool = (mapId, x, y) => mapId === 'beach' && y === ROCKPOOL.y && x >= ROCKPOOL.x && x < ROCKPOOL.x + ROCKPOOL.w && inPool();
addInteraction(USE.onTop, ({ tx, ty, mapId }) => !!atPool(mapId, tx, ty) && pickAreaForage('beach', ROCKPOOL.x, ROCKPOOL.y));
addPrompt(USE.onTop, ({ tx, ty, mapId }) => (atPool(mapId, tx, ty) ? 'Reach into the pool' : null));
addEntities(() => {
  const f = mapNow() === 'beach' && inPool();
  return f ? [{ y: ROCKPOOL.y * T + 14.5, draw: (c) => drawForageArt(c, ROCKPOOL.x * T + 4, ROCKPOOL.y * T - 2, f.type) }] : [];
});
