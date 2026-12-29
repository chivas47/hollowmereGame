// Save upgrades, in order. merge() (core/state.js) fills missing fields with defaults first, then runs
// every step newer than the save's version (S.v, 0 before v118), then stamps SAVE_VERSION.
// A step rewrites old data into a new shape or works out a value from other fields; a plain default
// for a new field belongs in newState() instead. Each step gets a test in tests/state.test.mjs.
import { SEED_SLOT, OLD_SEED_SLOTS, OLD_FIRST_SEED_SLOT } from '../data/hotbar.js';
import { MAPS, SOLID } from '../data/maps.js';
import { T, W, H } from './constants.js';
import { farmStage } from './stage.js';
import { FURNITURE } from '../data/furniture.js';
import { LAYOUTS } from '../data/layouts.js';
import { GEAR_BASES } from '../data/gear.js';
import { CLOTHES } from '../data/clothing.js';

export const MIGRATIONS = [
  // v1 (v118): everything from before saves had a version. Each check still looks at what the save
  // holds, since a save without a version can come from any game version up to v117.
  { v: 1, run(s, saved) {
    // v8: one seed slot replaced the four crop slots (old keys 6 to 9).
    if (!saved.seedSel && saved.slot >= OLD_FIRST_SEED_SLOT) {
      s.seedSel = OLD_SEED_SLOTS[saved.slot - OLD_FIRST_SEED_SLOT] || 'turnip';
      s.slot = SEED_SLOT;
    }
    // v10: chickens need feed. Existing flocks get a week's worth so they keep laying.
    if (saved.feed === undefined) s.feed = s.chickens.length * 7;
    // v28: eggs moved into coopGoods; barns built before the milk pail keep milking.
    if (saved.eggs > 0) { s.coopGoods.egg = (s.coopGoods.egg || 0) + saved.eggs; s.eggs = 0; }
    if (!saved.ranch && saved.built?.barn) s.ranch.pail = true;
    // v32: nothing counted earnings before; the gold on hand stands in.
    if (saved.earned === undefined) s.earned = Math.max(0, s.gold);
    // v48: no welcome letter for a farm already under way.
    if (saved.day > 3 && !saved.mailRead) s.mailRead.push('welcome');
  } },
  // v2 (v122): the arrival scene and the first week. A farm made before them has arrived already; one past
  // its first week skips the goals (one still in it gets credit for what it has done, systems/firstweek.js).
  { v: 2, run(s, saved) {
    if (saved.profile || saved.day > 1) s.firstWeek.arrived = true;
    if (saved.day > 7) s.firstWeek.over = true;
  } },
  // v3 (v153): what you did yesterday (systems/news.js) counts from today. A farm from before starts its count at
  // what it already has, so its first night does not report every donation and the wedding as new.
  { v: 3, run(s, saved) {
    if (saved.news) return;
    s.news.today.museumAt = s.museum.donated.length;
    s.news.today.spouseAt = s.spouse || null;
  } },
  // v4 (v159, roadmap 75c): the village and the town were laid out again (benches, a garden and trees where there
  // was open ground). A farmer saved standing on what is now solid there goes to the lane by the town's south edge
  // or the village's north lane, whichever map they were on.
  { v: 4, run(s) {
    const to = { village: [10, 1], town: [10, 22] }[s.map];
    if (!to) return;
    const t = MAPS[s.map].grid[Math.floor((s.y - 2) / T)]?.[Math.floor(s.x / T)];
    if (t && !SOLID.has(t)) return;
    s.x = to[0] * T + 8; s.y = to[1] * T + 12;
  } },
  // v5 (v238, roadmap 82): the quarry now waits behind a broken bridge that the workroom mends. Every farm from
  // before already had the quarry, so its bridge starts mended.
  { v: 5, run(s) { s.quarryBridge = true; } },
  // v6 (v244, roadmap 84e): firsts already passed are not played: a farm with farming XP has harvested, and one with
  // the greenhouse or past floor 100 has those behind it (those two play only as they happen anyway).
  { v: 6, run(s) {
    s.cutscenes ||= {};
    if (s.skills?.farming > 0) s.cutscenes.harvest ||= s.day;
    if (s.built?.greenhouse === true) s.cutscenes.greenhouse ||= s.day;
    if ((s.mineDeepest || 0) >= 100) s.cutscenes.hollow100 ||= s.day;
  } },
  // v7 (v252, roadmap 85c): the Bestiary starts with every kind the farm has already defeated as met. What they
  // dropped was never kept, so those rows stay "?" until a kind drops them again.
  { v: 7, run(s) {
    for (const [k, n] of Object.entries(s.slain || {})) if (n > 0 && !s.bestiary.seen.includes(k)) s.bestiary.seen.push(k);
  } },
  // v8 (v319, roadmap 111): the guided first day (v308) is for a farm that has not played its opening yet. Decided here,
  // after step 2 has marked farms from before v122 as arrived (merge() read the raw save before, so a Year-two farm from
  // before v122 replayed the guide). Every teaching feature judges old farms by core/stage.js farmStage.
  { v: 8, run(s, saved) {
    if (!saved.firstWeek?.guide) s.firstWeek.guide.off = farmStage(s) !== 'new';
  } },
  // v9 (v331, roadmap 114): the furniture collection (G.S.house.owned) starts with every piece the farm already has,
  // placed anywhere or waiting in the kit, so a furnished house is not counted as empty.
  { v: 9, run(s) {
    const have = new Set(s.house.owned);
    for (const p of Object.values(s.placed || {})) if (FURNITURE[p?.kind]) have.add(p.kind);
    for (const [k, n] of Object.entries(s.kit || {})) if (n > 0 && FURNITURE[k]) have.add(k);
    s.house.owned = [...have];
  } },
  // v10 (v332, roadmap 116a): farmer two's own skills. One who has already played on this farm (partner.picked) shared
  // yours until now, so starts with a copy of them and nothing they earned is lost; one who never has starts new, as a
  // farmhand joining a Stardew farm does. Their energy and health tops follow from these on loading.
  { v: 10, run(s, saved) {
    if (saved.partner?.skills || !s.partner.picked) return;
    s.partner.skills = { ...s.skills };
    s.partner.professions = Object.fromEntries(Object.entries(s.professions || {}).map(([k, v]) => [k, [...v]]));
  } },
  // v11 (v341, roadmap 118c): Nuno: old farms grow. A farm saved at 24 x 16 becomes its layout's big size (data/layouts.js
  // big). It grows east and south only, so every tile keeps its coordinates and nothing saved moves; the old edge's
  // exits move out with joinFarm(). grownFrom tells systems/clearing.js to clutter the new land. Wide acres was big already.
  { v: 11, run(s) {
    if (s.bigFarm || LAYOUTS[s.layout]?.size) return;
    s.bigFarm = true;
    s.grownFrom = { w: W, h: H };
  } },
  // v12 (97c): the chapel crypt became the catacombs (60 x 40) and the key came in three pieces. A farm that already
  // had the key keeps it (its pieces counted found); one that took the blade has every step of the catacombs done, so
  // its gates stand open. A farmer saved inside the old one-room crypt steps out onto Mournfield by its door.
  { v: 12, run(s, saved) {
    const d = saved.dusk || {};
    if (d.key) s.dusk.pieces = ['tangle', 'gloam', 'barrow'];
    if (d.blade) s.dusk.cata = { sconces: [0, 1, 2, 3], levers: true, brazier: true, gallery: true, waves: true, boss: true };
    if (s.map === 'crypt') Object.assign(s, { map: 'mournfield', x: 19 * T + 8, y: 16 * T + 12, dir: 'down' });
  } },
  // v13 (roadmap 84j): first-visit scenes. A farm past its first day has been to the shops, and one that has been
  // down the Hollow has seen it; those are marked seen. Fainting and the 2 am drop leave no trace, so they still play once.
  { v: 13, run(s) {
    s.cutscenes ||= {};
    if ((s.day || 1) > 1) { s.cutscenes.store ||= s.day; s.cutscenes.smithy ||= s.day; }
    if ((s.mineDeepest || 0) > 0) s.cutscenes.hollow ||= s.day;
    // v359 (84k): the other buildings, where the save shows you used them. The tavern and the clinic leave no trace.
    if (Object.values(s.built || {}).some((b) => b)) s.cutscenes.carpenter ||= s.day;
    if (s.chickens?.length || s.animals?.length) s.cutscenes.ranch ||= s.day;
    if (s.museum?.donated?.length) s.cutscenes.museum ||= s.day;
    if (s.goalsClaimed?.length) s.cutscenes.lodge ||= s.day;
  } },
  // v14 (v360, roadmap 84l): first visits to the hall, picture house, Oasis and casino, seen where the save shows
  // them used: the old wing given to, a film watched, club coins or a desert trade.
  { v: 14, run(s) {
    s.cutscenes ||= {};
    const r = s.restore || {};
    if (Object.keys(r.given || {}).length || r.rival || r.done) s.cutscenes.hall ||= s.day;
    if ((s.theatre?.day || 0) > 0) s.cutscenes.theatre ||= s.day;
    const club = (s.casino?.coins || 0) > 0 || s.casino?.bought?.length;
    if (club) s.cutscenes.casino ||= s.day;
    if (club || (s.desertTraded || 0) > 0) s.cutscenes.oasis ||= s.day;
  } },
  // v15 (v361, roadmap 84m): the deep zones. A farm that opened the cavern or the vent, or reached the forge, has seen it.
  { v: 15, run(s) {
    s.cutscenes ||= {};
    if (s.cavernOpen) s.cutscenes.cavern ||= s.day;
    if (s.ventOpen) s.cutscenes.vent ||= s.day;
    if ((s.ventDeepest || 0) >= 10) s.cutscenes.forge ||= s.day;
  } },
  // v16 (v362, roadmap 84n): the Smoke Peak. A farm that has climbed it has seen it, and its summit if it got there.
  { v: 16, run(s) {
    s.cutscenes ||= {};
    const d = s.nuts?.peakDeepest || 0;
    if (d > 0) s.cutscenes.peak ||= s.day;
    if (d >= 10) s.cutscenes.summit ||= s.day;
  } },
  // v396 (roadmap 126): the food and drink buffs, the blessing and the Hollow's ward became statuses
  // (G.S.status.player). One still running in the save carries on, with its bonuses and its time.
  { v: 17, run(s, saved) {
    const old = [['food', saved.buff], ['drink', saved.drink], ['blessing', saved.blessing], ['ward', saved.hollow?.ward]];
    let seq = Math.max(0, ...s.status.player.map((r) => r.seq));
    for (const [id, b] of old) {
      if (!b || typeof b !== 'object' || !Number.isFinite(b.until) || b.until <= (s.time || 0)) continue;
      const levels = Object.fromEntries(Object.entries(b).filter(([k, v]) => k !== 'id' && k !== 'until' && Number.isFinite(v)));
      s.status.player.push({ id, seq: ++seq, stacks: 1, left: null, until: b.until, params: { levels }, src: typeof b.id === 'string' ? b.id : null, ticks: [null], data: {} });
    }
    delete s.buff; delete s.drink; delete s.blessing; if (s.hollow) delete s.hollow.ward;
  } },
  // v398 (roadmap 128a): weapons, rings, the trinket and boots with defense became gear pieces (s.gear). Each kept
  // piece's uid is its old key (a second ring of a kind: key#2), so the forge's gems, enchantments, tiers and kills,
  // keyed by weapon, carry on. Worn things stay worn; rings and trinkets in the bag move to the gear bag; every pair
  // of boots with defense in the wardrobe becomes a piece too (the wardrobe keeps its look).
  { v: 18, run(s, saved) {
    const items = {}, worn = { mainHand: null, offHand: null, helmet: null, chest: null, gloves: null, boots: null, amulet: null, ring1: null, ring2: null, trinket: null };
    const add = (base) => { let uid = base; for (let n = 2; items[uid]; n++) uid = `${base}#${n}`; items[uid] = { base, rarity: 'common', level: 1, affixes: [] }; return uid; };
    const weapons = Array.isArray(saved.weapons) && saved.weapons.length ? saved.weapons : ['oldblade'];
    for (const k of new Set(weapons)) if (GEAR_BASES[k]?.kind === 'weapon') add(k);
    if (items[saved.weapon]) worn.mainHand = saved.weapon;
    (Array.isArray(saved.rings) ? saved.rings : []).forEach((k, i) => { if (GEAR_BASES[k]?.kind === 'ring') worn[i ? 'ring2' : 'ring1'] = add(k); });
    if (GEAR_BASES[saved.trinket]?.kind === 'trinket') worn.trinket = add(saved.trinket);
    for (const [k, n] of Object.entries(s.bag || {})) {
      const kind = GEAR_BASES[k]?.kind;
      if (kind !== 'ring' && kind !== 'trinket') continue;
      for (let i = 0; i < n; i++) add(k);
      s.bag[k] = 0; if (s.qbag) delete s.qbag[k];   // 0, as a new farm's bag lists every item
    }
    for (const k of Object.keys(s.wardrobe || {})) if (s.wardrobe[k] && GEAR_BASES[k]?.kind === 'boots') { const u = add(k); if (s.outfit?.shoes === k) worn.boots = u; }
    s.gear = { items, worn };
    delete s.weapons; delete s.weapon; delete s.rings; delete s.trinket;
  } },
  // roadmap 136b: first-week goals pay. Goals a save had already done were done unpaid; they stay unpaid
  // (counted as paid), so loading an older farm mid-week drops no surprise gold on it.
  { v: 19, run(s) {
    s.firstWeek.paid = { ...s.firstWeek.done };
  } },
  // roadmap 180e1: jackets have a slot of their own. A jacket worn as a shirt (the cardigan) moves to it, on you, on
  // every mannequin and in what neighbours last saw you in (so it is not news to them).
  { v: 20, run(s) {
    const fix = (o) => { if (o && typeof o === 'object' && CLOTHES[o.shirt]?.slot === 'jacket') { o.jacket = o.shirt; o.shirt = null; } };
    fix(s.outfit); fix(s.talks?.wore?.outfit);
    for (const p of Object.values(s.placed || {})) fix(p?.outfit);
  } },
  // roadmap 197: a crafted umbrite band and a tide ring from a fishing chest went to the bag, where nothing could wear
  // them: each becomes the gear piece it should have been.
  { v: 21, run(s) {
    for (const [k, n] of Object.entries(s.bag || {})) {
      if (!(n > 0) || !['ring', 'trinket'].includes(GEAR_BASES[k]?.kind)) continue;
      for (let i = 0, c = 2; i < n; i++) {
        let uid = k; for (; s.gear.items[uid]; c++) uid = `${k}#${c}`;
        s.gear.items[uid] = { base: k, rarity: 'common', level: 1, affixes: [] };
      }
      s.bag[k] = 0; if (s.qbag) delete s.qbag[k];
    }
  } },
  // roadmap 204: Mournfield, the north tomb and the catacombs were built again: either farmer saved in one steps out
  // before the door of the tomb they were in (from the graveyard itself, before the chapel's). Things that lay there go.
  { v: 22, run(s) {
    const out = (p) => {
      if (!p || !['mournfield', 'barrow', 'crypt'].includes(p.map)) return;
      const [x, y] = p.map === 'barrow' ? [62, 7] : [35, 26];
      Object.assign(p, { map: 'mournfield', x: x * T + 8, y: y * T + 12, dir: 'down' });
    };
    out(s); out(s.partner?.at);
    if (s.areaForage) delete s.areaForage.mournfield;
    if (s.cutWeeds) delete s.cutWeeds.mournfield;
  } },
  // roadmap 276: the Dunes grew from one screen to a wide map with the old one in its corner. Whoever was saved where a
  // ridge or a palm stands now steps to the coach; what was cut there grows back, as it would on a new map.
  { v: 23, run(s) {
    for (const p of [s, s.partner?.at]) {
      if (p?.map !== 'desert') continue;
      const t = MAPS.desert.grid[Math.floor((p.y - 2) / T)]?.[Math.floor(p.x / T)];
      if (t === undefined || SOLID.has(t)) Object.assign(p, { x: 2 * T + 8, y: 8 * T + 12, dir: 'right' });
    }
    if (s.cutWeeds) delete s.cutWeeds.desert;
  } },
  // roadmap 362: skills and mastery take about three times the XP. Every farm keeps its levels and how far along the next
  // one it was, for both farmers. The curves are written out here, so a later change to them does not change this step.
  { v: 24, run(s) {
    const LEVELS = [[0, 50, 130, 250, 420, 650, 950, 1330, 1800, 2380, 3100], [0, 60, 230, 460, 780, 1300, 2000, 2900, 4150, 6000, 9000]];
    const MASTERY = [[0, 2070, 5170, 9300, 14500, 20700, 28000], [0, 6000, 15000, 27000, 42000, 60000, 81000]];
    const move = (xp, [from, to]) => {
      if (!(xp > 0)) return 0;
      const i = from.filter((n) => xp >= n).length - 1;
      if (i === from.length - 1) return Math.floor(to[i] + xp - from[i]);
      return Math.floor(to[i] + (xp - from[i]) / (from[i + 1] - from[i]) * (to[i + 1] - to[i]));
    };
    for (const who of [s, s.partner]) for (const k of Object.keys(who?.skills || {})) who.skills[k] = move(who.skills[k], LEVELS);
    s.mastery.xp = move(s.mastery.xp, MASTERY);
  } },
];

export const SAVE_VERSION = MIGRATIONS[MIGRATIONS.length - 1].v;

export function migrate(s, saved) {
  const from = saved.v || 0;
  for (const m of MIGRATIONS) if (m.v > from) m.run(s, saved);
  s.v = SAVE_VERSION;
}
