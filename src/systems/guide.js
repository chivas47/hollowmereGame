// v308 (roadmap 100): the guided first day (data/guide.js). G.S.firstWeek.guide = { step, off, v }: the step reached,
// whether it is over (finished or skipped) and the version of the steps it was saved under. Old farms load with it
// off (core/migrations.js step 8, by core/stage.js farmStage). Starts once the opening is over. G.guide is what the HUD shows this frame:
// { id, say, slot, use, count, aim: {tx, ty} | null } or null.
// v310 (roadmap 102): the field is one looping step that picks the next real action each moment (farmAction), so
// the line, the slot, the key and the arrow always agree, and till, plant and water repeat for every seed.
import { G, mapNow, me } from '../core/game.js';
import { save } from '../core/state.js';
import { T } from '../core/constants.js';
import { on, notify, changed, emit } from '../core/events.js';
import { addUpdater, addLayer, standing } from '../core/registry.js';
import { MAPS } from '../data/maps.js';
import { slotKind } from '../data/hotbar.js';
import { GUIDE, GUIDE_DONE, GUIDE_BACK, FARM, FIELD_GOAL } from '../data/guide.js';
import { CROPS } from '../data/crops.js';
import { dateParts } from '../core/time.js';
import { drawPointer } from '../render/guide.js';
import { tileOf } from './world.js';
import { SHOPS } from '../data/town.js';
import { VENUES, venueMap } from '../data/venues.js';
import { piecesOf } from '../data/interiors.js';
import { exitToward, doorOf } from './wayfind.js';
import { openToday } from './town.js';
import { fmtTime } from '../core/time.js';
import { TILE } from '../data/tiles.js';

const state = (S = me()) => S.firstWeek.guide;
export const guideOn = (S = me()) => !!S?.firstWeek?.arrived && !state(S).off;

// What the steps check, read from the save.
export function facts(S = me()) {
  const soil = Object.values(S.soil || {}), crops = soil.filter((t) => t.crop);
  return {
    held: slotKind(S), map: S.map, day: S.day, tilled: soil.length, crops: crops.length,
    wet: crops.filter((t) => t.w).length, dry: crops.filter((t) => !t.w && !t.crop.dead).length, empty: soil.length - crops.length,
    seeds: growable(S).reduce((a, k) => a + S.seeds[k], 0), water: S.water ?? 0,
    sel: S.seeds?.[S.seedSel] > 0 && growable(S).includes(S.seedSel),   // the seed type in hand can go in the ground
    talked: Object.values(S.npcs || {}).filter((n) => n.talked > 0).length,
    time: S.time, shopped: !!state(S).shopped,   // 136c: Fenn's counter seen (its dialog opened)
    shopShut: !openToday('store') || S.time >= SHOPS.store.close,
  };
}

// Seed types you have that grow on the farm today (a type out of season cannot be planted).
const growable = (S) => Object.keys(S.seeds || {}).filter((k) => S.seeds[k] > 0 && CROPS[k]?.seasons.includes(dateParts(S.day).season));

// The nearest tile to the farmer that passes test(x, y, tile), on the map shown (never the one you stand on).
function nearest(S, test) {
  const g = MAPS[S.map].grid, meTile = tileOf(S.x, S.y);
  let best = null, bd = Infinity;
  g.forEach((row, y) => [...row].forEach((c, x) => {
    if (!test(x, y, c)) return;
    const d = (x - meTile.tx) ** 2 + (y - meTile.ty) ** 2;
    if (d && d < bd) { bd = d; best = { tx: x, ty: y }; }
  }));
  return best;
}
const soilAt = (S, x, y) => S.soil[`${x},${y}`];
const grass = (S, x, y, c) => c === TILE.grass && !soilAt(S, x, y) && !S.placed[`${x},${y}`];
const byField = (S, x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => soilAt(S, x + a, y + b));
// Polish 65: the way out of the map from an exit on its edge (an angle for render/guide.js), or null for any other tile.
export function outward(map, tx, ty) {
  if (!MAPS[map]?.exits?.[`${tx},${ty}`]) return null;
  const g = MAPS[map].grid, w = g[0].length, h = g.length;
  return tx === 0 ? Math.PI : tx === w - 1 ? 0 : ty === 0 ? -Math.PI / 2 : ty === h - 1 ? Math.PI / 2 : null;
}
// 433: grass nobody stands on: a hoe there would pat the pet, or talk to whoever it is.
const taken = (S) => new Set(standing(S.map).map((p) => { const t = tileOf(p.x, p.y); return `${t.tx},${t.ty}`; }));
const openGrass = (S) => { const on = taken(S); return (x, y, c) => grass(S, x, y, c) && !on.has(`${x},${y}`); };
const AIMS = {
  grass: (S) => nearest(S, openGrass(S)),
  // grass beside the field already dug, so the rows grow together; the nearest grass for the first
  till: (S) => { const open = openGrass(S); return nearest(S, (x, y, c) => open(x, y, c) && byField(S, x, y)) || AIMS.grass(S); },
  soil: (S) => nearest(S, (x, y) => soilAt(S, x, y) && !soilAt(S, x, y).crop),
  dry: (S) => nearest(S, (x, y) => { const t = soilAt(S, x, y); return t?.crop && !t.w && !t.crop.dead; }),
  well: (S) => nearest(S, (x, y, c) => c === TILE.well || c === TILE.water),
  village: (S) => { const e = Object.entries(MAPS[S.map].exits || {}).find(([, x]) => x.to === 'village'); if (!e) return null; const [tx, ty] = e[0].split(',').map(Number); return { tx, ty }; },
  bed: (S) => nearest(S, (x, y, c) => (S.map === 'farm' ? c === TILE.houseDoor : S.map === 'house' && c === TILE.bed)),
  // 136c: Fenn's: inside, its counter; in town, its door; anywhere else, the exit that starts the way to town
  fenn: (S) => {
    if (S.map === venueMap('store')) { const p = piecesOf('store').find((q) => q.opens); return p ? { tx: p.x + Math.floor(p.w / 2), ty: p.y + p.h - 1 } : null; }
    return S.map === VENUES.store.map ? doorOf(S.map, VENUES.store.tiles) : exitToward(S.map, VENUES.store.map);
  },
};
export const aimAt = (kind, S = me()) => (AIMS[kind] ? AIMS[kind](S) : null);

// The field's next action: 'till', 'plant', 'water' or 'refill', or null when there is nothing left to do.
// Until the first seed is watered it is one tile at a time (water, else plant, else till), so a new farmer does the
// whole round once; after that what you hold comes first (till a row, plant it, water it), with fewer switches.
export function farmAction(S = me(), f = facts(S)) {
  const can = { water: f.dry > 0 && f.water > 0, refill: f.dry > 0 && f.water === 0, plant: f.seeds > 0 && f.empty > 0, till: f.seeds > f.empty };
  const held = { can: f.water > 0 ? 'water' : 'refill', seeds: 'plant', hoe: 'till' }[f.held];
  const k = f.wet > 0 && held && can[held] ? held : ['water', 'refill', 'plant', 'till'].find((x) => can[x]) || null;
  return k === 'plant' && f.held === 'seeds' && !f.sel ? 'swap' : k;
}

// What the field step shows: the action, with the tool to take until it is in hand.
function farmLine(S, f) {
  const k = farmAction(S, f);
  if (!k) return null;
  const a = FARM[k], inHand = f.held === a.slot;
  return { say: inHand ? a.say : a.take, slot: inHand ? null : a.slot, use: inHand && !a.key, key: inHand ? a.key : null, count: `${f.crops}/${Math.min(f.crops + f.seeds, FIELD_GOAL)} planted`, aim: aimAt(a.aim, S) };
}

// Moves past every step already done; returns the step to show (or null), ending the guide after the last.
export function advance(S = me(), quiet = false) {
  const g = state(S), f = facts(S);
  while (g.step < GUIDE.length && GUIDE[g.step].done(f)) {
    if (!quiet && GUIDE[g.step].end) { notify(GUIDE[g.step].end); emit('sfx', 'chime'); }
    g.step++;
  }
  if (g.step >= GUIDE.length && !g.off) { g.off = true; if (!quiet) { notify(GUIDE_DONE); emit('sfx', 'chime'); } }
  return g.off ? null : GUIDE[g.step];
}
export function skipGuide() { const g = state(); g.off = true; g.skipped = true; G.guide = null; save(); changed(); }

// The line for the step shown now, or null.
export function guideLine(S = me()) {
  const s = advance(S, true);
  if (!s || (s.from && S.time < s.from)) return null;
  if (s.map && S.map !== s.map && !(s.aim === 'bed' && S.map === 'house')) return { id: s.id, say: GUIDE_BACK, aim: null };
  if (s.farm) { const l = farmLine(S, facts(S)); return l && { id: s.id, ...l }; }
  return { id: s.id, say: sayOf(s, S), slot: s.slot, use: s.use, aim: s.aim ? aimAt(s.aim, S) : null };
}
// 136c: the shop step's words follow where you are and the hour.
function sayOf(s, S) {
  if (s.id !== 'shop') return s.say;
  if (S.map === venueMap('store')) return s.counter;
  if (S.time < SHOPS.store.open) return s.early.replace('{open}', fmtTime(SHOPS.store.open));
  return S.map === VENUES.store.map ? s.here : s.say;
}
// 136c: the counter's dialog opened: the shop step is done.
on(SHOPS.store.ui, () => { if (G.S?.firstWeek?.guide) state().shopped = true; });

let t = 0;
addUpdater((dt) => {
  if ((t -= dt) > 0) return;
  t = 0.15;
  const S = me();
  if (!guideOn(S) || G.cut) { G.guide = null; return; }
  const was = state(S).step;
  advance(S);   // says each step's end as it is done
  if (state(S).step !== was) changed();
  G.guide = guideOn(S) ? guideLine(S) : null;
});
on('game:loaded', () => { if (guideOn()) advance(me(), true); G.guide = null; });

// The arrow over the spot, above the evening tint so it shows at night too.
addLayer(1001, (c) => { const a = G.guide?.aim; if (a && (!G.view || G.view === G.S)) drawPointer(c, a.tx * T + T / 2, a.ty * T, outward(mapNow(), a.tx, a.ty)); });
