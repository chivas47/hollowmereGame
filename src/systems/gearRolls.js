// v401 (roadmap 128b): gear that drops: which base, its rarity and its affixes, by the item level where it fell
// (data/affixes.js). Creatures drop a piece now and then (an elite more often, a boss always, at rare or better);
// chests sometimes hold one. Every random draw takes a roll function (Math.random unless a test passes its own).
import { G } from '../core/game.js';
import { on, notify } from '../core/events.js';
import { WEAPONS, RINGS } from '../data/weapons.js';
import { CLOTHES } from '../data/clothing.js';
import { GEAR_BASES, aPiece, lineOf } from '../data/gear.js';
import { AFFIXES, RARITY_AFFIXES, TIER_FROM, rarityWeights, GEAR_DROPS, NO_DROP, GROUND_LEVEL, MAP_LEVEL, BAND_GEAR, BAND_SHARE, BOSS_FIT } from '../data/affixes.js';
import { ATTRIBUTES } from '../data/attributes.js';
import { theCreature } from '../data/monsters.js';
import { MINE, floorBand } from './mine.js';
import { giveGear, LOST } from './gear.js';

const pick = (weights, roll) => {
  const list = Object.entries(weights).filter(([, w]) => w > 0), total = list.reduce((t, [, w]) => t + w, 0);
  let r = roll() * total;
  for (const [k, w] of list) if ((r -= w) < 0) return k;
  return list[list.length - 1][0];
};

// What may drop at an item level, with weights: weapons whose damage suits the depth, rings by their price, boots by
// their defense, trinkets from level 60; v402: helmets, chest armor, gloves, amulets and off hands from their own level.
// Kinds weigh (KIND_WEIGHT) weapon 24, ring 20, boots 12, chest 10, helmet 9, gloves 7, amulet, off hand and trinket 6, split among their bases.
// boss (261): without the bases its depth has outgrown (BOSS_FIT), so a guardian never leaves a paring knife.
export function droppable(level, boss = false) {
  const fits = {
    weapon: (b) => WEAPONS[b.weapon].damage * 4 <= level + 12,
    ring: (b) => RINGS[b.ring].sell <= 300 + level * 7,
    boots: (b) => (CLOTHES[b.look].def || 0) * 20 <= level + 20,
    trinket: () => level >= 60,
  };
  for (const kind of ['helmet', 'chest', 'gloves', 'amulet', 'offhand']) fits[kind] = (b) => b.level <= level;   // v402: from their own level
  const KIND_WEIGHT = { weapon: 24, ring: 20, boots: 12, trinket: 6, helmet: 9, chest: 10, gloves: 7, amulet: 6, offhand: 6 }, by = {};
  for (const [k, b] of Object.entries(GEAR_BASES)) if (!NO_DROP.includes(k) && fits[b.kind]?.(b)) (by[b.kind] ||= []).push(k);
  if (boss) {
    const best = {};
    for (const k of Object.values(by).flat()) { const l = lineOf(k); if (l) best[l.line] = Math.max(best[l.line] || 0, l.strength); }
    for (const kind of Object.keys(by)) by[kind] = by[kind].filter((k) => { const l = lineOf(k); return !l || l.strength >= best[l.line] * BOSS_FIT - 1e-9; });
  }
  const out = {};
  for (const [kind, keys] of Object.entries(by)) for (const k of keys) out[k] = KIND_WEIGHT[kind] / keys.length;
  return out;
}

// Which base drops: 255: in a mine band, BAND_SHARE of the time one of the pieces that suit it, else any the level allows.
export function rollBase(level, band = null, roll = Math.random, boss = false) {
  const all = droppable(level, boss), suits = (BAND_GEAR[band] || []).filter((k) => all[k]);
  if (suits.length && roll() < BAND_SHARE) return suits[Math.floor(roll() * suits.length)];
  return pick(all, roll);
}

export function rollRarity(level, { elite = false, boss = false } = {}, roll = Math.random) {
  const w = rarityWeights(level);
  if (boss) { w.common = 0; w.uncommon = 0; }
  let r = pick(w, roll);
  if (elite) { const again = pick(w, roll); if (RARITY_AFFIXES[again] > RARITY_AFFIXES[r]) r = again; }   // the better of two draws
  return r;
}

const tierOf = (level) => TIER_FROM.reduce((t, from, i) => (level >= from ? i : t), 0);
// A value within the tier's range, rounded as the attribute reads: whole points for levels, hundredths otherwise.
function affixValue(a, level, roll) {
  const [lo, hi] = a.tiers[tierOf(level)], v = lo + roll() * (hi - lo);
  return ATTRIBUTES[a.attr].kind === 'level' ? Math.round(v) : Math.round(v * 100) / 100;
}
// One affix by its id, its value drawn in the tier of the item level (Corvin's reforging uses it too).
export const affixFor = (id, level, roll = Math.random) => ({ id, attr: AFFIXES[id].attr, op: AFFIXES[id].op, value: affixValue(AFFIXES[id], level, roll) });
// Distinct affixes that may roll on this base kind, as many as the rarity gives.
export function rollAffixes(kind, rarity, level, roll = Math.random) {
  const pool = Object.entries(AFFIXES).filter(([, a]) => a.kinds.includes(kind)), out = [];
  for (let i = 0; i < RARITY_AFFIXES[rarity] && pool.length; i++) {
    const [id] = pool.splice(Math.floor(roll() * pool.length), 1)[0];
    out.push(affixFor(id, level, roll));
  }
  return out;
}

// A whole piece: { base, rarity, level, affixes }. base may be given (a chest's weapon); otherwise drawn by level and band.
export function rollPiece({ level = 1, elite = false, boss = false, base = null, band = null } = {}, roll = Math.random) {
  const lv = Math.max(1, Math.round(level)), b = base || rollBase(lv, band, roll, boss), rarity = rollRarity(lv, { elite, boss }, roll);
  return { base: b, rarity, level: lv, affixes: rollAffixes(GEAR_BASES[b].kind, rarity, lv, roll) };
}
// Rolls a piece and gives it (to the gear bag, or the lost and found if it is full); says so. Returns its uid.
export function dropGear(opts, how, roll = Math.random) {
  const p = rollPiece(opts, roll), uid = giveGear(p.base, p);
  if (uid && uid !== LOST) notify(`${how} ${aPiece(p.base, p.rarity)}!`);
  return uid;
}

// A creature's defeat: its depth's item level (outside the mines, its map's: MAP_LEVEL), its chance (elites thrice, bosses always).
// 255: in the mines the level is the strength of the floor you are on, as for a chest. The creature's own floor will not
// do: a guardian's is always 1, and any other's is that strength already (floor: only when no floor was entered).
on('monster:slain', ({ kind, map, floor, elite, boss }) => {
  if (!G.S?.gear) return;
  const level = map === 'mine' ? MINE.eff || floor || GROUND_LEVEL : MAP_LEVEL[map] ?? GROUND_LEVEL;
  const chance = boss ? GEAR_DROPS.boss : GEAR_DROPS.creature * (elite ? GEAR_DROPS.elite : 1);
  if (Math.random() < chance) dropGear({ level, elite, boss, band: map === 'mine' ? floorBand() : null }, `${theCreature(kind)} dropped`);
});
