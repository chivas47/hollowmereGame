// Tilling, watering, planting, harvesting, growth and seasonal withering.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addLayer, addEntities, addPrompt } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { today } from '../core/time.js';
import { CROPS, cropStage, seedsName } from '../data/crops.js';
import { ITEMS } from '../data/items.js';
import { drawSoil, drawCrop, drawStillCrop, cropGlint } from '../render/sprites.js';
import { keptRow } from '../render/stamp.js';
import { drawSoilBed } from '../render/soilBed.js';
import { DIRS } from '../core/constants.js';
import { tier } from '../data/upgrades.js';
import { views, visible, inSight, perView } from '../render/views.js';
import { SEE_THROUGH } from '../data/caveHeight.js';
import { CROP_SIZES } from '../data/cropSizes.js';
import { CROPS_SHEET } from '../data/sprites.js';
import { useEnergy, tileAt, soilOf, placedHere } from './world.js';
import { tileOfKey } from '../core/tilekey.js';
import { swingAt } from './effects.js';
import { perkLift } from './animation.js';
import { addItem, rollCropQuality } from './quality.js';
import { has } from './professions.js';
import { skillLevel } from './skills.js';
import { PLACEABLES } from '../data/crafting.js';
import { QUALITY } from '../data/quality.js';
import { rainWaters } from './weather.js';
import { PressKey, pressKey } from '../core/controls.js';
import { TILE } from '../data/tiles.js';
import { an } from '../core/format.js';

const ENERGY = { hoe: 2, wideHoe: 3, water: 2, clear: 1 };
export const isRipe = (crop) => crop.age >= (crop.need || CROPS[crop.type].days);   // need: days after growth tonics
const fertOf = (s) => (s?.fert ? PLACEABLES[s.fert] : null);

// Soil lives on the farm, in the greenhouse and on the island (v65); greenhouse and island crops ignore seasons.
// Takes the ripe crop off a soil tile (a regrowing plant stays) and says what came off. Also used by the
// helper hut (systems/helpers.js). Quality is rolled here.
export function harvest(s) {
  const c = CROPS[s.crop.type], q = c.packet === 'fiber' ? 0 : rollCropQuality(skillLevel('farming'), fertOf(s)?.quality || 0);
  const item = c.packet === 'wild' || c.packet === 'fiber' ? c.produce[Math.floor(Math.random() * c.produce.length)] : s.crop.type;
  const n = c.amount ? c.amount[0] + Math.floor(Math.random() * (c.amount[1] - c.amount[0] + 1)) : c.yield || 1;
  const type = s.crop.type;
  if (c.regrow) { s.crop.age = (s.crop.need || c.days) - c.regrow; s.crop.picked = true; }   // the plant stays and fruits again; 301: picked, so it is drawn grown (data/crops.js cropStage)
  else s.crop = null;
  const extra = (!c.packet && has('bountiful') && Math.random() < 0.25 ? 1 : 0) + (c.extra && Math.random() < c.extra ? 1 : 0);   // v34: bountiful; v335: the crop's own chance (potato)
  if (!c.packet && !c.regrow && has('seedsaver') && Math.random() < 0.2) G.S.seeds[type]++;   // v34: seedsaver
  return { item, n: n + extra, q };
}

addInteraction(USE.soil, ({ tx, ty, tile, mapId, item }) => {
  const soil = soilOf(mapId);
  if (!soil || tile !== TILE.grass) return false;
  const S = me(), key = `${tx},${ty}`, s = soil[key], indoors = mapId === 'greenhouse' || mapId === 'island';   // v65: the island ignores seasons too
  const seed = item === 'seeds' ? S.seedSel : null;

  if (s?.crop?.dead) {
    if (!useEnergy(ENERGY.clear)) return true;
    swingAt(tx, ty, 'hoe', () => { if (soil[key] === s && s.crop?.dead) { s.crop = null; notify('Cleared the withered crop.'); changed(); } });
    return true;
  }
  if (s?.crop && isRipe(s.crop)) {
    const h = harvest(s), { item, q } = h;
    const n = h.n + (G.S.mastery.claimed.includes('farming') && Math.random() < 0.1 ? 1 : 0);   // v40: farming mastery
    addItem(item, n, q);
    const what = `${q ? `${QUALITY[q].name.toLowerCase()} ` : ''}${ITEMS[item].name}`;
    notify(`Picked ${n > 1 ? `${what} x${n}` : an(what)}.`);
    emit('gather', { skill: 'farming', item, n, xp: Math.max(3, Math.round(ITEMS[item].sell / 10)) });
    changed();
    return true;
  }

  if (item === 'item') return false;   // v300: food in an item slot is eaten (systems/hotbarItems.js) where there is nothing to pick

  if (item === 'hoe') {
    const reach = tier(S, 'hoe').reach, [dx, dy] = DIRS[S.dir], targets = [];
    for (let i = 0; i < reach; i++) {
      const x = tx + dx * i, y = ty + dy * i;
      if (tileAt(x, y) === TILE.grass && !soil[`${x},${y}`]) targets.push(`${x},${y}`);
    }
    if (!targets.length) { notify(reach > 1 ? 'Nothing left to till there.' : 'That soil is already tilled.'); return true; }
    if (!useEnergy(reach > 1 ? ENERGY.wideHoe : ENERGY.hoe)) return true;
    swingAt(tx, ty, 'hoe', () => {   // v425: the soil turns as the blade bites (core/landing.js)
      targets.forEach((k) => { if (!soil[k]) soil[k] = { w: rainWaters(mapId), crop: null }; });   // rain soaks fresh soil too
      changed();
    });
  } else if (item === 'can') {
    if (!s) { notify('Till the ground first.'); return true; }
    if (S.water <= 0) { notify('The can is empty. Refill it at the well.'); return true; }
    if (!useEnergy(ENERGY.water)) return true;
    swingAt(tx, ty, 'can', () => {   // v425: wet as the water reaches it
      if (soil[key] !== s || S.water <= 0) return;
      if (S.toolEnch.can !== 'bottomless') S.water--;   // v39
      s.w = true;
      if (s.crop) emit('watered', { map: mapId, x: tx, y: ty });   // v123: the crop perks up and drips (systems/animation.js)
      changed();
    });
  } else if (CROPS[seed]) {
    const c = CROPS[seed], season = today().season;
    if (!s) { notify('Till the ground first.'); return true; }
    if (s.crop) { notify('Something is already growing here.'); return true; }
    if (!indoors && !c.seasons.includes(season)) { notify(`${c.name} won't grow in ${season}. Plant it in ${c.seasons.join(' or ')}. ${PressKey('seeds')} to switch seeds.`); return true; }
    if (S.seeds[seed] <= 0) { notify(`No ${seedsName(seed)} left. The general store in town sells them, or ${pressKey('seeds')} to switch.`); return true; }
    swingAt(tx, ty, 'seed', () => {   // v425: sown as the seed lands
      if (soil[key] !== s || s.crop || !(S.seeds[seed] > 0)) return;
      // Mixed seeds become a random crop that grows here and now.
      const pool = c.packet === 'mixed' ? Object.keys(CROPS).filter((k) => !CROPS[k].packet && (indoors || CROPS[k].seasons.includes(season))) : null;
      const type = pool ? pool[Math.floor(Math.random() * pool.length)] : seed, grow = CROPS[type].days;
      const speed = (fertOf(s)?.speed || 0) + (has('grower') ? 0.1 : 0) + (has('quickgrow') ? 0.1 : 0);   // v34: grower, quickgrow
      S.seeds[seed]--; s.crop = { type, age: 0, ...(speed ? { need: Math.max(1, Math.round(grow * (1 - speed))) } : {}) };
      changed();
    });
  }
  changed();
  return true;
});

on('day:end', (report) => {
  for (const s of [...Object.values(G.S.soil), ...Object.values(G.S.greenSoil), ...Object.values(G.S.islandSoil)]) {
    if (s.crop && !s.crop.dead && (s.w || CROPS[s.crop.type].dry) && !isRipe(s.crop)) { s.crop.age++; report.grown++; }
    const keep = fertOf(s)?.retain || 0;
    s.w = keep > 0 && Math.random() < keep;   // mulch can keep the soil damp
  }
});

on('season:changed', ({ to, report }) => {
  for (const s of Object.values(G.S.soil)) {
    if (s.crop && !s.crop.dead && !CROPS[s.crop.type].seasons.includes(to)) { s.crop.dead = true; report.withered++; }
  }
});

// 301: soil shows under each thing set down among the tilled tiles (a sprinkler, a scarecrow) with soil on three sides or
// more, wet when most of what is round it is: those tiles, "x,y" -> { w }. Paths and trees lie on their own ground. Only
// the picture: nothing is tilled there. placed: what stands on that map (world.js placedOn).
const OWN_GROUND = new Set(['floor', 'tree']);
export function soilUnder(soil, placed) {
  const under = {};
  for (const { p, x, y } of placed) {
    const at = `${x},${y}`;
    if (soil[at] || OWN_GROUND.has(PLACEABLES[p.kind]?.kind)) continue;
    const by = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => soil[`${x + a},${y + b}`]).filter(Boolean);
    if (by.length >= 3) under[at] = { w: by.filter((s) => s.w).length * 2 > by.length };
  }
  return under;
}

// 364: the tilled tiles in view, or just under it (a crop may stand taller than its tile): [{ x, y, s }].
const soilHere = perView(() => {
  const out = [], soil = soilOf(mapNow());
  for (const k in soil) { const [x, y] = tileOfKey(k); if (inSight((x - 1) * T, (y - 1) * T, (x + 2) * T, (y + 2) * T)) out.push({ x, y, s: soil[k] }); }
  return out;
});
addLayer(10, (c) => {
  const map = mapNow(), soil = soilOf(map);
  if (!soil) return;
  const bed = drawSoilBed(c, map, soil, soilUnder(soil, placedHere()));   // the whole bed first (its corner tiles reach into neighbours), then crops
  for (const { x, y, s } of soilHere()) {
    const low = s.crop && LOW.has(cropStage(s.crop));
    if (bed && !low) continue;
    if (!inSight(x * T, y * T - T, (x + 1) * T, (y + 1) * T)) continue;
    if (!bed) drawSoil(c, x * T, y * T, s.w, s.fert);
    if (low) drawCrop(c, x * T, y * T - perkLift(map, x, y), s.crop);
  }
});
// 301: seeds and sprouts lie flat on the bed, everyone walks over them; from there on a crop stands on its tile and is
// sorted with everyone. One tall enough to hide a farmer (HIDES px) goes see-through while they are behind it.
const LOW = new Set(['seed', 'sprout']), FOOT = 13, HIDES = 17;
const cropTall = (crop) => CROP_SIZES[crop.type]?.[CROPS_SHEET.cols[cropStage(crop)]] ?? 14;
// 367: the standing crops of each row in view, the whole row across the map: y -> [{ x, crop }], left to right.
const cropRows = perView(() => {
  const rows = new Map(), soil = soilOf(mapNow()), v = visible();
  for (const k in soil) {
    const { crop } = soil[k];
    if (!crop || LOW.has(cropStage(crop))) continue;
    const [x, y] = tileOfKey(k);
    if (y * T < v.y - T || y * T > v.y + v.h + T) continue;
    if (rows.has(y)) rows.get(y).push({ x, crop }); else rows.set(y, [{ x, crop }]);
  }
  for (const row of rows.values()) row.sort((a, b) => a.x - b.x);
  return rows;
});
// 367: a row is one picture (render/stamp.js keptRow), but for a crop that is see-through or perking up just now.
addEntities(() => {
  const map = mapNow(), out = [];
  if (!soilOf(map)) return out;
  const v = visible(), who = views().filter((w) => w.map === map).map((w) => w.farmer);
  for (const [y, row] of cropRows()) {
    const Y = y * T, y0 = Y + FOOT, shows = row.filter(({ x }) => x * T >= v.x - T && x * T <= v.x + v.w);
    if (!shows.length) continue;
    out.push({ y: y0, draw: (c) => {
      const apart = [];
      for (const { x, crop } of shows) {
        const X = x * T, tall = cropTall(crop), lift = perkLift(map, x, y);
        const hid = tall >= HIDES && who.some((f) => Math.abs(f.x - X - 8) < 13 && f.y < y0 && f.y > y0 - tall);
        if (hid || lift) apart.push({ X, crop, lift, hid });
      }
      const x0 = row[0].x * T, from = row.map(({ x, crop }) => `${x}${crop.type}${cropStage(crop)}`).join();
      keptRow(c, `crops|${map}|${y}`, from, x0, Y - T, row.at(-1).x * T + T - x0, T * 2, (g) => { for (const { x, crop } of row) drawStillCrop(g, x * T, Y, crop); }, apart.map(({ X }) => [X, X + T]));
      for (const { x, crop } of shows) if (!apart.some((p) => p.X === x * T)) cropGlint(c, x * T, Y, crop);
      for (const { X, crop, lift, hid } of apart) { const a = c.globalAlpha; if (hid) c.globalAlpha = a * SEE_THROUGH; drawCrop(c, X, Y - lift, crop); c.globalAlpha = a; }
    } });
  }
  return out;
});

// Used by the debug panel.
export function ripenAll() {
  for (const s of [...Object.values(G.S.soil), ...Object.values(G.S.greenSoil), ...Object.values(G.S.islandSoil)]) if (s.crop && !s.crop.dead) s.crop.age = s.crop.need || CROPS[s.crop.type].days;
}

addPrompt(USE.soil, ({ tx, ty, tile, mapId }) => {   // v112: the HUD's prompt
  const s = soilOf(mapId)?.[`${tx},${ty}`];
  if (tile !== TILE.grass || !s?.crop) return null;
  if (s.crop.dead) return 'Clear the withered crop';
  return isRipe(s.crop) ? `Harvest ${CROPS[s.crop.type].name}` : null;
});
