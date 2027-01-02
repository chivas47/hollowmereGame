// v303: the Duskmarch (data/duskmarch.js), west of the village and the town. Two rules:
// Weeds: thick clumps (WEED) block the woods' ways until a weapon swing cuts them, Zelda's way: any swing that
//   reaches a clump cuts it, sometimes giving fiber, mixed seeds or a little health. Cut clumps grow back the next
//   morning. G.S.cutWeeds[map] holds today's cut tiles ("x,y") so a reload keeps them cut; G.S.cutDay is its day.
// Creatures: the woods' kinds come out each time you walk in, by day or night; after dark Mournfield's dead rise,
//   a few as you arrive and more every NIGHT.every game minutes up to NIGHT.max. Morning clears them all.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify, retile } from '../core/events.js';
import { addInteraction, addLayer, addEntities } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { motion } from '../core/motion.js';
import { drawMood } from '../render/dusk.js';
import { THICKET, thicketAt, drawThicket } from '../render/thicket.js';
import { visible } from '../render/views.js';
import { SEE_THROUGH } from '../data/caveHeight.js';
import { dateParts } from '../core/time.js';
import { casterOf } from './castshadows.js';
import { MAPS, sizeOf } from '../data/maps.js';
import { rewrite } from './world.js';
import { addPlaceClock, visitOver, tellAll } from './partner.js';
import { MONSTERS } from '../data/monsters.js';
import { WEED, DUSK_MAPS, DUSK_CREATURES, NIGHT, WEED_DROPS } from '../data/duskmarch.js';
import { spawnSlimes, creaturesOn } from './monsters.js';
import { addItem } from './quality.js';
import { burst } from './animation.js';
import { TILE } from '../data/tiles.js';

// Every weed tile as the maps were built, so they can be put back each morning.
const SOWN = Object.fromEntries(DUSK_MAPS.map((id) => [id, MAPS[id].grid.flatMap((row, y) => row.flatMap((t, x) => (t === WEED ? [`${x},${y}`] : [])))]));
export const weedsOn = (id) => SOWN[id] || [];

function apply() { rewrite(DUSK_MAPS, layWeeds); }   // 312: only the clumps cut or grown back
function layWeeds() {
  const S = me(), cut = S?.cutWeeds || {};
  for (const id of DUSK_MAPS) {
    const g = MAPS[id].grid, gone = new Set(cut[id] || []);
    for (const k of SOWN[id]) { const [x, y] = k.split(',').map(Number); g[y][x] = gone.has(k) ? TILE.grass : WEED; }
    // forage never sits under a clump that grew back
    if (S?.areaForage?.[id]) S.areaForage[id] = S.areaForage[id].filter((f) => g[f.y][f.x] !== WEED);
  }
}
export function regrow() { const S = me(); if (!S) return; S.cutWeeds = {}; S.cutDay = S.day; apply(); }
on('game:loaded', () => { const S = me(); if (S.cutDay !== S.day || !S.cutWeeds || typeof S.cutWeeds !== 'object') regrow(); else apply(); });
on('game:reset', () => { if (me()) regrow(); });
on('day:start', regrow);

// Cuts the clump at (x, y) on the map; returns true if there was one.
export function cutWeed(id, x, y) {
  const g = MAPS[id]?.grid, S = me();
  if (g?.[y]?.[x] !== WEED) return false;
  g[y][x] = TILE.grass;
  (S.cutWeeds[id] ||= []).push(`${x},${y}`);
  const px = x * T + 8, py = y * T + 10;
  burst(px, py, ['#3f7a33', '#6aa64a', '#2f5a2a', '#a8c070'], 12, { speed: 55, up: 45, size: 2, life: 0.5, gravity: 160, shrink: true });
  if (Math.random() < WEED_DROPS.fiber) addItem('fiber', 1);
  if (Math.random() < WEED_DROPS.mixed) S.seeds.mixed = (S.seeds.mixed || 0) + 1;
  if (S.hp < S.maxHp && Math.random() < WEED_DROPS.heal) { S.hp = Math.min(S.maxHp, S.hp + WEED_DROPS.healHp); emit('sfx', 'pickup'); }
  emit('gather', { skill: 'foraging', xp: WEED_DROPS.xp });
  return true;
}

// A swing (systems/monsters.js) cuts every clump whose middle it reaches.
on('swing', ({ map, x, y, reach }) => {
  if (!SOWN[map]?.length) return;
  const g = MAPS[map].grid, r = reach + 6;
  const cut = [];
  for (let ty = Math.floor((y - r) / T); ty <= Math.floor((y + r) / T); ty++) for (let tx = Math.floor((x - r) / T); tx <= Math.floor((x + r) / T); tx++) {
    if (g[ty]?.[tx] === WEED && Math.hypot(tx * T + 8 - x, ty * T + 8 - y) <= r && cutWeed(map, tx, ty)) cut.push([tx, ty]);
  }
  if (cut.length) { emit('sfx', 'rustle'); retile(map, cut); changed(); }   // v381: repaints the cut clumps only
});

// Facing a clump without a weapon in hand: say how to get through. Sits with farm debris, above the sword (weapon),
// which it lets through.
addInteraction(USE.debris, ({ tx, ty, mapId, item }) => {
  if (item === 'sword' || MAPS[mapId]?.grid[ty]?.[tx] !== WEED) return false;
  notify('Thick weeds block the way. Swing your weapon (slot 5) to cut through.');
  return true;
});

// 272: the weeds and dead trees stand among everyone (thicket.png); a tree goes faint while it hides a farmer.
addEntities(() => {
  const id = mapNow();
  if (!DUSK_MAPS.includes(id)) return [];
  const v = visible(), g = MAPS[id].grid, out = [], snow = dateParts(G.S.day).season === 'Winter', feet = [G.S, G.P2].filter((f) => f?.map === id);
  const x1 = Math.ceil((v.x + v.w) / T) + 1, y1 = Math.ceil((v.y + v.h) / T) + 3;
  for (let y = Math.max(0, Math.floor(v.y / T)); y <= y1; y++) for (let x = Math.max(0, Math.floor(v.x / T) - 1); x <= x1; x++) {
    const t = g[y]?.[x];
    if (!THICKET.has(t)) continue;
    const tree = t === TILE.deadTree, X = x * T + 8, Y = y * T + 13, name = thicketAt(t, x, y);
    const hid = tree && feet.some((f) => Math.abs(f.x - X) < 14 && f.y > (y - 3) * T && f.y < y * T + 10);
    out.push({ y: Y, shadow: casterOf(tree ? 'deadTree' : 'weeds', X, Y), draw: (c) => { c.save(); if (hid) c.globalAlpha *= SEE_THROUGH; drawThicket(c, x, y, name, snow); c.restore(); } });
  }
  return out;
});

// ---- creatures ----
const pick = (list) => { let t = Math.random() * list.reduce((a, [, w]) => a + w, 0); for (const [k, w] of list) if ((t -= w) < 0) return k; return list[0][0]; };
const between = ([lo, hi]) => lo + Math.floor(Math.random() * (hi - lo + 1));
function populate(map, n, kinds, keep) {
  for (let i = 0; i < n;) {
    const kind = pick(kinds), pack = MONSTERS[kind].pack, k = pack ? Math.min(pack[1], n - i) : 1;
    spawnSlimes(map, k, kind, keep || i > 0);
    i += k;
  }
}
const night = { day: -1, last: 0, told: -1 };
on('map:changed', (id) => {
  const c = DUSK_CREATURES[id];
  if (c && visitOver(id, id) && !creaturesOn(id).length) populate(id, between(c.n), c.day, false);   // back each time you come in
  if (id === NIGHT.map && visitOver(id, id) && !creaturesOn(id).length) night.day = -1;   // the night starts over for a new visit
});

addPlaceClock(NIGHT.map, () => {
  const S = me();
  if (S.time < NIGHT.from) return;
  const fresh = night.day !== S.day;
  if (fresh) {
    night.day = S.day; night.last = S.time;
    populate(NIGHT.map, between(NIGHT.first), NIGHT.kinds, false);
    if (night.told !== S.day) { night.told = S.day; tellAll(NIGHT.map, 'The ground in Mournfield shifts. The dead are rising: keep your weapon close.'); }
    return;
  }
  if (S.time - night.last < NIGHT.every) return;
  night.last = S.time;
  const room = NIGHT.max - creaturesOn(NIGHT.map).length;
  if (room > 0) populate(NIGHT.map, Math.min(room, between(NIGHT.rise)), NIGHT.kinds, true);
});
on('day:start', () => { night.day = -1; });
on('game:reset', () => { night.day = -1; night.told = -1; });

// 97a's key chain moved to systems/catacombs.js (97c: the key in three pieces, the north tomb, the catacombs).

// 97b: the maps' mood over the ground, under everyone (render/dusk.js).
addLayer(8, (c) => {
  const S = me(); if (!S) return;
  const { w, h } = sizeOf(mapNow());
  drawMood(c, mapNow(), w, h, S.time, performance.now() / 1000, !motion.shake);   // still with screen shake off (the reduced-motion choice)
});
