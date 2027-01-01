// Clearing the farm. G.S.debris: "x,y" on the farm -> { kind, hp?, stage? } holds weeds, stones, twigs,
// large stumps and wild alder trees (data/clearing.js). They are solid: the farm grid gets a 'Y' at
// runtime, like placed objects. Debris creeps back onto free grass overnight; alders grow from cones
// and seed themselves. This module also plants alder cones from the kit, opens and closes gates,
// takes fences, gates and paths back up, and draws all of it.
import { light } from '../core/pace.js';
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addLayer, addEntities, addArrival } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { today } from '../core/time.js';
import { MAPS, farmGrid } from '../data/maps.js';
import { ITEMS } from '../data/items.js';
import { PLACEABLES } from '../data/crafting.js';
import { COOP, BARN, GREENHOUSE, UPGRADES, tier } from '../data/upgrades.js';
import { DEBRIS, ALDER, CREEP, START_CLUTTER, SWING, GRASS } from '../data/clearing.js';

const TAP = { item: 'syrup', every: 8 };   // Stardew: a tapper on a maple fills in 9 days
const tapNights = () => (has('tapper') ? 6 : TAP.every);   // v34: tapper
import { farmPlan } from '../data/layouts.js';
import { drawDebris, debrisLook, drawAlder, drawFence, drawGate, drawFloor, drawTap } from '../render/sprites.js';
import { drawRock } from '../render/tiles.js';
import { useEnergy, placedHere } from './world.js';
import { swingAt } from './effects.js';
import { addItem } from './quality.js';
import { lean } from './wind.js';
import { over } from '../render/seeThrough.js';
import { drawOldTree } from '../render/woods.js';
import { drawSwaying, shiftOf } from '../render/sway.js';
import { inSight, perView, visible } from '../render/views.js';
import { keptRow } from '../render/stamp.js';
import { tileOfKey, placeKey } from '../core/tilekey.js';
import { addRustle, rustleOf } from './rustle.js';
import { WIND, RUSTLE } from '../data/atmosphere.js';
import { pickUp, tileFor } from './placeables.js';
import { giantAt } from './giants.js';
import { has } from './professions.js';
import { DEBRIS_CASTERS } from '../data/casters.js';   // roadmap 179
import { TILE } from '../data/tiles.js';
import { FLOORS } from '../data/quarryFloor.js';   // 317
import { rockLook } from '../data/caveMood.js';
import { hasTallRock, drawTallRock, paintRock } from '../render/caveDecor.js';
import { an } from '../core/format.js';

const grid = () => MAPS.farm.grid;
const inRect = (x, y, f) => x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h;
const inYard = (x, y, yd) => x >= yd.x0 && x <= yd.x1 && y >= yd.y0 && y <= yd.y1;
const kept = (x, y) => y < 6 || (Math.abs(x - 6) <= 1 && y <= 7) ||   // the path, the house and the pet's bowl (6,5)
  [COOP, BARN, GREENHOUSE].some((b) => inRect(x, y, b.footprint)) || inYard(x, y, COOP.yard) || inYard(x, y, BARN.yard);

// Open farm grass where debris may appear: not tilled, built on, placed on or kept clear for buildings.
export function freeTile(x, y) {
  const k = `${x},${y}`;
  return grid()[y]?.[x] === TILE.grass && !kept(x, y) && !G.S.soil[k] && !G.S.placed[k] && !G.S.debris[k] && !giantAt(x, y);
}
// v28: grass may also grow in the animal yards, where the animals graze it.
export function grassTile(x, y) {
  const k = `${x},${y}`;
  if (freeTile(x, y)) return true;
  return grid()[y]?.[x] === TILE.grass && (inYard(x, y, COOP.yard) || inYard(x, y, BARN.yard)) && ![COOP, BARN].some((b) => inRect(x, y, b.footprint))
    && !G.S.soil[k] && !G.S.placed[k] && !G.S.debris[k];
}
const walkable = (d) => !!DEBRIS[d.kind]?.walk;
const hasSilo = () => Object.values(G.S.placed).some((p) => p.kind === 'silo');

function randomFree(near = null, only = null) {
  const out = [];
  const g = grid();
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++) {
    if (near && (Math.abs(x - near[0]) > 2 || Math.abs(y - near[1]) > 2)) continue;
    if (only && !only(x, y)) continue;
    if (freeTile(x, y)) out.push([x, y]);
  }
  return out.length ? out[Math.floor(Math.random() * out.length)] : null;
}

// ---- Keeping the grid in step with G.S.debris ----
// written: "x,y" -> the tile under it (grass, or quarry floor and sand on some farm layouts).
const written = new Map();
const GROUND = new Set([TILE.grass, TILE.stoneFloor, TILE.sand]);
function put(x, y, d) {
  const k = `${x},${y}`;
  G.S.debris[k] = d;
  if (walkable(d)) return;   // grass leaves the tile as it is
  if (!written.has(k)) written.set(k, grid()[y][x] === TILE.placed ? TILE.grass : grid()[y][x]);
  grid()[y][x] = TILE.placed;
}
function remove(k) {
  const [x, y] = k.split(',').map(Number);
  delete G.S.debris[k];
  if (written.has(k)) { grid()[y][x] = written.get(k); written.delete(k); }
}
// For farm layouts (systems/farmPerks.js): puts debris on a free ground tile.
export function addDebris(x, y, d) { if (GROUND.has(grid()[y]?.[x]) && !G.S.debris[`${x},${y}`]) put(x, y, d); }
// only(x, y): v341 (roadmap 118c) limits it to some tiles (a grown farm's new land).
function scatter(counts, only = null) {
  for (const [kind, n] of Object.entries(counts)) for (let i = 0; i < n; i++) {
    const t = randomFree(null, only); if (!t) return;
    put(...t, kind === 'alder' ? { kind, stage: ALDER.stages } : { kind });
  }
}

// Undo this module's tiles before another save loads (other modules check the grid on game:loaded).
function unmark() {
  written.forEach((t, k) => { const [x, y] = k.split(',').map(Number); if (grid()[y]?.[x] === TILE.placed) grid()[y][x] = t; });   // v321: ?. a larger farm loaded before
  written.clear();
}
on('game:reset', unmark);
// Fix (boulders that never broke): the layouts' boulders ('R') were scenery no tool could break. Each becomes boulder
// debris the first time a farm loads with it; S.boulders keeps every tile ever turned, so a broken one never comes back
// and land a farm grows into gets its own. The tile under one is its ground: quarry floor or sand beside it, else grass.
// 304: the same for the trees a layout stands on its land, kept in S.oldTrees. The trees every farm has (data/maps.js farmGrid:
// its border and the few that fill its corners) stay as they are: they are the edge of the map.
function settleLand(S) {
  const g = grid(), edge = farmGrid(g[0].length, g.length);
  g.forEach((row, y) => row.forEach((t, x) => {
    const tree = t === TILE.tree && edge[y][x] !== TILE.tree;
    if (t !== TILE.rock && !tree) return;
    const done = tree ? S.oldTrees : S.boulders;
    const k = `${x},${y}`, near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => g[y + b]?.[x + a]);
    row[x] = near.includes(TILE.stoneFloor) ? TILE.stoneFloor : near.includes(TILE.sand) ? TILE.sand : TILE.grass;
    if (done.includes(k)) return;
    done.push(k);
    if (!S.debris[k] && !S.soil[k] && !S.placed[k]) S.debris[k] = { kind: tree ? 'oldtree' : 'boulder' };
  }));
}

on('game:loaded', () => {
  unmark();
  const S = me(), unset = !S.debris;
  if (unset) { S.debris = {}; S.boulders = []; S.oldTrees = []; }   // a new farm, or a save from before v19 (these go with the debris)
  settleLand(S);
  if (unset) {
    const fresh = S.day === 1 && !Object.keys(S.soil).length, extra = fresh ? farmPlan(S.layout, S.bigFarm).perks.alders || 0 : 0;
    const { grass = 0, ...rest } = fresh ? { ...START_CLUTTER.new, alder: START_CLUTTER.new.alder + extra } : START_CLUTTER.old;
    const times = fresh ? farmPlan(S.layout, S.bigFarm).perks.clutter || 1 : 1;   // v321 (roadmap 112b): a bigger farm starts with more
    scatter(Object.fromEntries(Object.entries(rest).map(([k, n]) => [k, n * times])));
    // v28: a new farm's grass grows in the animal yards, ready for the first animals to graze.
    const yards = [COOP.yard, BARN.yard].flatMap((yd) => { const t = []; for (let y = yd.y0; y <= yd.y1; y++) for (let x = yd.x0; x <= yd.x1; x++) if (grassTile(x, y)) t.push([x, y]); return t; });
    for (let i = 0; i < grass && yards.length; i++) put(...yards.splice(Math.floor(Math.random() * yards.length), 1)[0], { kind: 'grass' });
  }
  for (const k of Object.keys(S.debris)) {
    if (written.has(k)) continue;   // just scattered
    const [x, y] = k.split(',').map(Number);
    if (!GROUND.has(grid()[y]?.[x]) || S.soil[k] || S.placed[k]) { delete S.debris[k]; continue; }
    if (walkable(S.debris[k])) continue;
    written.set(k, grid()[y][x]); grid()[y][x] = TILE.placed;
  }
  // v341 (roadmap 118c): a farm saved small has grown to its layout's big size (core/migrations.js step 11). The new
  // land, east and south of the old edges, starts as wild as a new big farm's (Nuno: the same clutter, not cleared).
  if (S.grownFrom) {
    const { w, h } = S.grownFrom, p = farmPlan(S.layout, S.bigFarm), times = Math.max(1, (p.perks.clutter || 1) - 1);
    const { grass, ...rest } = { ...START_CLUTTER.new, alder: START_CLUTTER.new.alder + (p.perks.alders || 0) };
    scatter(Object.fromEntries(Object.entries(rest).map(([k, n]) => [k, n * times])), (x, y) => x >= w - 1 || y >= h - 1);
    S.grownFrom = null;
    notify('Your farm has grown: new land to the east and south, wild and waiting to be cleared.');
  }
});

// ---- Overnight: debris creeps in, alders grow and seed ----
on('day:start', (report) => {
  const S = me(), winter = today().season === 'Winter', all = Object.entries(S.debris);
  for (const [, d] of all) if (d.tap && !d.tap.ready && --d.tap.timer <= 0) d.tap.ready = true;   // taps fill in any season
  const trees = all.filter(([, d]) => d.kind === 'alder');
  for (const [k, d] of trees) {
    if (winter) break;
    if (d.stage < ALDER.stages) { if (Math.random() < ALDER.grow) d.stage++; continue; }
    if (trees.length < ALDER.maxTrees && Math.random() < ALDER.spread) {
      const t = randomFree(k.split(',').map(Number));
      if (t) put(...t, { kind: 'alder', stage: 0 });
    }
  }
  const grass = all.filter(([, d]) => d.kind === 'grass');
  if (!winter) for (const [k] of grass) {
    if (Object.values(S.debris).filter((d) => d.kind === 'grass').length >= GRASS.max) break;
    if (Math.random() >= GRASS.spread) continue;
    const [x, y] = k.split(',').map(Number), n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => grassTile(a, b));
    if (n.length) put(...n[Math.floor(Math.random() * n.length)], { kind: 'grass' });
  }
  let crept = 0;
  const loose = all.filter(([, d]) => CREEP.weights[d.kind]).length, total = Object.values(CREEP.weights).reduce((a, b) => a + b, 0);
  const still = S.built.clocktower === true;   // v30: the clock tower stops debris creeping in
  for (let i = 0; i < (still ? 0 : CREEP.perNight) && loose + crept < CREEP.cap; i++) {
    if (Math.random() >= CREEP.chance) continue;
    const t = randomFree(); if (!t) break;
    let roll = Math.random() * total, kind = 'weeds';
    for (const [kk, w] of Object.entries(CREEP.weights)) { if ((roll -= w) < 0) { kind = kk; break; } }
    put(...t, { kind }); crept++;
  }
  report.debris = crept;
});

// ---- Clearing ----
const toolName = (k) => (k === 'pick' ? 'pickaxe' : k);
const listOr = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} or ${a[a.length - 1]}` : a[0]);
function drop(drops) {
  const got = [];
  for (const [item, [lo, hi]] of Object.entries(drops)) {
    const n = lo + Math.floor(Math.random() * (hi - lo + 1));
    if (!n) continue;
    addItem(item, n); got.push(`${ITEMS[item].name} x${n}`);
  }
  return got;
}
const XP = { weeds: ['foraging', 1], stone: ['mining', 1], twig: ['foraging', 1], stump: ['foraging', 25], alder: ['foraging', 12], oldtree: ['foraging', 12], alderstump: ['foraging', 2],
  copperrock: ['mining', 5], ironrock: ['mining', 10], crate: ['foraging', 2], grass: ['foraging', 0], meteorite: ['mining', 25], boulder: ['mining', 15] };   // v218

// USE.debris: above the sword (weapon) and the well (refill), so any tool aimed at debris reaches it.
addInteraction(USE.debris, ({ tx, ty, mapId, item }) => {
  if (mapId !== 'farm') return false;
  const k = `${tx},${ty}`, d = G.S.debris[k];
  if (!d) return false;
  const young = d.kind === 'alder' && d.stage < ALDER.stages;
  // A tree tap (v27): fix one from the kit, collect syrup with anything but the axe.
  if (d.kind === 'alder' && !young && item === 'kit' && PLACEABLES[me().kitSel]?.kind === 'tap' && G.S.kit[me().kitSel] > 0) {
    if (d.tap) { notify('This alder already has a tap.'); return true; }
    G.S.kit[me().kitSel]--; d.tap = { timer: tapNights(), ready: false };
    emit('sfx', 'place'); notify(`Fixed a tap to the alder. Syrup in ${tapNights()} nights.`); changed();
    return true;
  }
  if (d.tap && item !== 'axe') {
    if (!d.tap.ready) { notify(`The tap is filling. Syrup in ${d.tap.timer} night${d.tap.timer === 1 ? '' : 's'}.`); return true; }
    addItem(TAP.item, 1); d.tap = { timer: tapNights(), ready: false };
    emit('sfx', 'pickup'); notify(`Collected ${ITEMS[TAP.item].name.toLowerCase()}.`); changed();
    return true;
  }
  const def = DEBRIS[d.kind], tools = young ? ['axe', 'hoe', 'pick'] : def.tools;
  if (item === 'item') return false;   // v300: food in an item slot is eaten (systems/hotbarItems.js) rather than told about tools
  if (!tools.includes(item)) { notify(`${young ? 'A young alder' : def.name}: clear it with the ${listOr(tools.map(toolName))}.`); return true; }
  // v39: powerful. Fix: the pickaxe's upgrades count on the farm too (each tier hits harder, as the axe's do).
  const power = ['axe', 'pick'].includes(item) ? tier(me(), item).power + (G.S.toolEnch[item] === 'powerful' ? 1 : 0) : 1;
  if (def.axe && (item !== 'axe' || G.S.upgrades.axe < def.axe)) { notify(`This ${def.name.toLowerCase()} is too tough for a basic axe. The smithy in town can upgrade it.`); return true; }
  if (def.pick && (item !== 'pick' || G.S.upgrades.pick < def.pick)) { notify(`This ${def.name.toLowerCase()} is too tough for your pickaxe: it takes ${an(UPGRADES.pick.tiers[def.pick].label.toLowerCase())}. The smithy in town can upgrade it.`); return true; }
  if (item !== 'sword' && !useEnergy(SWING)) return true;
  swingAt(tx, ty, item, () => { if (G.S.debris[k] === d) clearBlow(tx, ty, d, young, power); });   // v425: as the tool lands
  return true;
});

// One blow landing on debris d at (tx, ty) with power: cleared, cut or knocked down a step.
function clearBlow(tx, ty, d, young, power) {
  const k = `${tx},${ty}`, def = DEBRIS[d.kind];
  if (young) { remove(k); notify('Cleared the young alder.'); changed(); return; }
  if (d.kind === 'grass') {
    remove(k);
    const hay = hasSilo() && Math.random() < GRASS.hay;
    if (hay) G.S.hay++;
    notify(hay ? `Cut the grass: +1 hay to the silo (${G.S.hay} in the loft).` : hasSilo() ? 'Cut the grass.' : 'Cut the grass. With a silo on the farm it would give hay.');
    changed();
    return;
  }
  d.hp = (d.hp ?? def.hp) - power;
  if (d.hp > 0) { changed(); return; }
  const drops = { ...(d.drops || def.drops) };
  if (drops.wood && has('forester')) drops.wood = drops.wood.map((n) => Math.round(n * 1.25));   // v34: forester
  if (drops.wood && G.S.mastery.claimed.includes('foraging')) drops.wood = drops.wood.map((n) => n + 1);   // v40: foraging mastery
  if (drops.wood && G.S.read.includes('pw_woodsman') && Math.random() < 0.1) drops.wood = drops.wood.map((n) => n * 2);   // v40: Woodsman's Secret
  const got = drop(drops);
  if (def.tree && has('lumberjack') && Math.random() < 0.25) { addItem('hardwood', 1); got.push('Hardwood x1'); }   // v34: lumberjack
  if (!got.length) got.push('nothing useful');
  remove(k);
  if (d.tap) { G.S.kit.treetap = (G.S.kit.treetap || 0) + 1; got.push('the tree tap back'); }
  if (def.tree) {
    put(tx, ty, { kind: 'alderstump' });
    emit('tree:felled');
    if (d.kind === 'alder' && Math.random() < ALDER.seedChance) { G.S.kit.alderseed++; got.push('an alder cone'); }
  }
  const [skill, xp] = XP[d.kind];
  emit('gather', { skill, xp });
  notify(`${def.tree ? 'Timber! ' : ''}${got.join(', ')}.`);
  changed();
}

// Planting an alder cone or a grass starter from the kit. USE.sow: just above placing crafted objects (put).
addInteraction(USE.sow, ({ tx, ty, tile, mapId, item }) => {
  if (item === 'kit' && PLACEABLES[me().kitSel]?.kind === 'grass' && G.S.kit[me().kitSel] > 0 && tile === TILE.grass) {
    if (mapId !== 'farm' || !grassTile(tx, ty)) { notify('Grass grows on open farm grass and in the animal yards.'); return true; }
    G.S.kit[me().kitSel]--;
    put(tx, ty, { kind: 'grass' });
    emit('sfx', 'seed');
    notify('Planted a tuft of grass. It spreads, and animals graze it in their yard.');
    changed();
    return true;
  }
  if (item !== 'kit' || PLACEABLES[me().kitSel]?.kind !== 'sprout' || !(G.S.kit[me().kitSel] > 0) || tile !== TILE.grass) return false;
  if (mapId !== 'farm' || !freeTile(tx, ty)) { notify('Alder cones grow on open farm grass, away from buildings and the path.'); return true; }
  G.S.kit[me().kitSel]--;
  put(tx, ty, { kind: 'alder', stage: 0 });
  emit('sfx', 'seed');
  notify('Planted an alder cone. It grows into a tree over a few weeks.');
  changed();
  return true;
});

// Fences, gates and paths. USE.onTop: above opening placed objects (fixture) and fruit trees (ownUse).
const builtKind = (map, x, y) => PLACEABLES[G.S.placed[placeKey(map, x, y)]?.kind]?.kind;
addInteraction(USE.onTop, ({ tx, ty, mapId, item }) => {
  const key = placeKey(mapId, tx, ty), p = G.S.placed[key], kind = PLACEABLES[p?.kind]?.kind;
  if (!['fence', 'gate', 'floor'].includes(kind)) return false;
  if (item === 'axe' || item === 'pick') { if (!useEnergy(SWING)) return true; swingAt(tx, ty, item, () => { if (G.S.placed[key] === p) pickUp(tx, ty); }); return true; }   // v425: knocked loose as the tool lands
  if (kind === 'gate') {
    p.open = !p.open;
    MAPS[mapId].grid[ty][tx] = tileFor(p);
    emit('sfx', 'door');
    changed();
    return true;
  }
  if (kind === 'fence') { notify('Take fences down with the axe or pickaxe.'); return true; }
  return false;   // a path: let the tile below it be used as normal ground
});

// ---- Drawing ----
// What is built and in view (307: only that is gathered), of these kinds.
function builtHere(kinds) {
  const out = [];
  for (const { p, x, y } of placedHere()) {
    const kind = PLACEABLES[p.kind].kind;
    if (kinds.includes(kind) && shows(x, y)) out.push({ p, kind, x, y });
  }
  return out;
}
// 364: the farm's clutter in view, or near enough to throw its shadow or lean into it: [{ x, y, d }].
const debrisHere = perView(() => {
  const out = [], all = mapNow() === 'farm' ? G.S.debris : null;
  for (const k in all) { const [x, y] = tileOfKey(k); if (shows(x, y, 4, 4)) out.push({ x, y, d: all[k] }); }   // an alder is tall and its shadow long
  return out;
});
const shows = (x, y, side = 1, up = 1) => inSight((x - side) * T, (y - up) * T, (x + 1 + side) * T, (y + 2) * T);
const restOf = (kind, x, y, season) => `${kind}|${season}|${debrisLook(kind, x, y)}`;   // its picture standing still (render/sway.js)

// The farm's grass rustles as you walk into it (systems/rustle.js); it stays walkable, for the grazing animals.
addRustle((mapId, x, y) => mapId === 'farm' && G.S.debris?.[`${x},${y}`]?.kind === 'grass');

// 367: Light graphics leave the wind out of the grass, so a row of it is one picture (render/stamp.js keptRow). A tuft you
// walk into still rustles. season's grass, whole rows across the farm: y -> [x], left to right.
const grassRows = perView(() => {
  const rows = new Map(), all = G.S.debris;
  for (const k in all) if (all[k].kind === 'grass') {
    const [x, y] = tileOfKey(k), v = visible();
    if (y * T + T > v.y && y * T < v.y + v.h) rows.set(y, [...(rows.get(y) || []), x]);
  }
  for (const row of rows.values()) row.sort((a, b) => a - b);
  return rows;
});
function drawStillGrass(c, season) {
  for (const [y, row] of grassRows()) {
    const x0 = row[0] * T, rustling = row.filter((x) => rustleOf('farm', x, y)).map((x) => [x * T, x * T + T]);
    keptRow(c, `grass|${y}`, season + row, x0, y * T, row.at(-1) * T + T - x0, T, (g) => { for (const x of row) drawDebris(g, x * T, y * T, 'grass', season); }, rustling);
  }
}

addLayer(9, (c) => {
  const { season } = today(), still = light() && mapNow() === 'farm';
  if (still) drawStillGrass(c, season);
  for (const { x, y, d } of debrisHere()) if (walkable(d) && shows(x, y)) {
    const r = d.kind === 'grass' && rustleOf('farm', x, y);
    const draw = (g) => drawDebris(g, x * T, y * T, d.kind, season);
    if (r) drawSwaying(c, x * T, y * T, T, T, r.lean, RUSTLE.bands.map(([a, b, m]) => [a, b, m * r.dir]), draw, restOf('grass', x, y, season));
    else if (d.kind === 'grass') still || drawSwaying(c, x * T, y * T, T, T, lean(x * T), WIND.grass, draw, restOf('grass', x, y, season));   // v103
    else drawDebris(c, x * T, y * T, d.kind, season);
  }
  for (const e of builtHere(['floor'])) drawFloor(c, e.x * T, e.y * T, e.p.kind, PLACEABLES[e.p.kind].color);
});

// A tree, its crown leaning in the wind (v103), see-through over somebody behind a big one (304): draw(px pushed).
const tall = (c, x, y, stage, draw) => {
  const X = x * T, p = stage ? shiftOf(lean(X), stage > 2 ? 2 : 1) : 0;
  if (stage < 2) draw(p); else over(c, X - 2 - stage, X + 18 + stage, (y + 1) * T - 2, stage * 11, () => draw(p));
};
// 317: a rock on the farm's own quarry floor is one of the quarry's rocks, with its ore in it: { look, tile }, or null
// for a stone lying anywhere else.
const QUARRY_ROCK = { stone: TILE.stoneRock, copperrock: TILE.copperRock, ironrock: TILE.ironRock };
export function quarryRock(x, y, kind, season = today().season) {
  const p = QUARRY_ROCK[kind] && MAPS.farm.patches?.at.get(`${x},${y}`);
  return p ? { look: rockLook(FLOORS[p.floor], season), tile: QUARRY_ROCK[kind] } : null;
}
// Painted before you see the farm, a rock at a time (312).
addArrival(function* (id) {
  if (id === 'farm') for (const [k, d] of Object.entries(G.S.debris || {})) {
    const [x, y] = tileOfKey(k), q = quarryRock(x, y, d.kind);
    if (q && hasTallRock(q.look)) { paintRock(q.look, x, y, q.tile); yield; }
  }
});

addEntities(() => {
  const out = [];
  const joins = (x, y) => ['fence', 'gate'].includes(builtKind(mapNow(), x, y));
  for (const e of builtHere(['fence', 'gate'])) {
    if (e.kind === 'fence') {
      const col = PLACEABLES[e.p.kind].color, n = [joins(e.x, e.y - 1), joins(e.x + 1, e.y), joins(e.x, e.y + 1), joins(e.x - 1, e.y)];
      out.push({ y: (e.y + 1) * T - 4, draw: (c) => drawFence(c, e.x * T, e.y * T, col, n) });
    } else if (e.kind === 'gate') {
      const across = joins(e.x - 1, e.y) || joins(e.x + 1, e.y) || !(joins(e.x, e.y - 1) || joins(e.x, e.y + 1));
      out.push({ y: (e.y + 1) * T - 4, draw: (c) => drawGate(c, e.x * T, e.y * T, !!e.p.open, across) });
    }
  }
  if (mapNow() !== 'farm') return out;
  const { season } = today(), bare = season === 'Winter';
  for (const { x, y, d } of debrisHere()) {
    if (walkable(d)) continue;
    const q = quarryRock(x, y, d.kind, season), tallRock = q && hasTallRock(q.look);
    const foot = tallRock ? DEBRIS_CASTERS.quarryrock : d.kind === 'alder' ? DEBRIS_CASTERS.alder[d.stage] : DEBRIS_CASTERS[d.kind];   // roadmap 179: its shadow
    out.push({ y: (y + 1) * T - 2, shadow: foot ? { x: x * T + 8, y: y * T + 14, w: foot.w, h: foot.h, a: 1 } : null, draw: d.kind === 'alder' ? (c) => tall(c, x, y, d.stage, (p) => { drawAlder(c, x * T, y * T, d.stage, season, p); if (d.tap) drawTap(c, x * T, y * T, d.tap.ready); })
      : d.kind === 'oldtree' ? (c) => tall(c, x, y, ALDER.stages, (p) => drawOldTree(c, x, y, season, p))
      : tallRock ? (c) => drawTallRock(c, x, y, q.look, q.tile)
      : d.kind === 'boulder' ? (c) => drawRock(c, x, y, { snow: bare })   // the same rock the layout drew
        : (c) => drawDebris(c, x * T, y * T, d.kind, season) });
  }
  return out;
});
