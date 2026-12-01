// v398 (roadmap 128a): gear with stats. Ten slots; every piece of gear is an item instance (the save: G.S.gear) made
// from a base type here. A base type: its slot, its hands (a two-handed main hand empties the off hand), what it
// stands on in the older tables (the weapon, the ring, the boots, the trinket keep their own data and specials), and
// its base stats as attribute modifiers for the status system's calculator (systems/status/modifiers.js).
// Plan and Nuno's answers: docs/sketches/128-gear.md. Rarity and affixes come with 128b; new kinds with 128d.
import { WEAPONS, RINGS } from './weapons.js';
import { CLOTHES } from './clothing.js';
import { TRINKETS } from './forge.js';

export const GEAR_SLOTS = Object.freeze(['mainHand', 'offHand', 'helmet', 'chest', 'gloves', 'boots', 'amulet', 'ring1', 'ring2', 'trinket']);
export const SLOT_NAMES = Object.freeze({
  mainHand: 'Main hand', offHand: 'Off hand', helmet: 'Helmet', chest: 'Chest armor', gloves: 'Gloves', boots: 'Boots',
  amulet: 'Amulet', ring1: 'Ring', ring2: 'Ring', trinket: 'Trinket',
});
// What kind of base fits a slot (a ring fits either ring slot).
export const SLOT_KIND = Object.freeze({ mainHand: 'weapon', offHand: 'offhand', helmet: 'helmet', chest: 'chest', gloves: 'gloves', boots: 'boots', amulet: 'amulet', ring1: 'ring', ring2: 'ring', trinket: 'trinket' });
export const slotsFor = (kind) => GEAR_SLOTS.filter((s) => SLOT_KIND[s] === kind);
export const GEAR_BAG = 36;   // Nuno: 36 pieces carried (worn ones do not count); extras sell or salvage (128b)
export const RARITIES = Object.freeze(['common']);   // 128b: uncommon, rare, epic
// v399 (roadmap 128c): rarity names and colours, Diablo's order (white, blue, yellow, purple) in Hollowmere's palette.
export const RARITY_NAMES = Object.freeze({ common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic' });
export const RARITY_COLOURS = Object.freeze({ common: '#e8dcc0', uncommon: '#6fa8dc', rare: '#e9b44c', epic: '#b07ae0' });

// Two-handed: hammers (the clubs) and the greatsword take both hands (Nuno: "two-handed weapons occupy both").
const TWO_HANDS = new Set(['greatsword']);
const handsOf = (k, w) => (w.kind === 'club' || w.kind === 'staff' || TWO_HANDS.has(k) ? 2 : 1);   // v402: staffs too

const own = (o) => Object.freeze(o);
// v402 (roadmap 128d): the new kinds. level: the item level it starts dropping at (systems/gearRolls.js); color: its
// icon's (render/gearArt.js). Sizes on Stardew's boots (defense 1 to 5) and rings: helmets and gloves a step under
// boots, chest armor the main defense, amulets a ring's worth. Off hands (sub): a shield blocks and guards, a tome
// teaches (skill XP) and sharpens (critical hits), a catalyst adds part of each hit as an element (adds), a parrying
// dagger quickens the hand.
const S = (attr, v, op = 'flat') => [attr, op, v];
const ARMOR = {
  leathercap:   { kind: 'helmet', name: 'Leather cap', level: 0, color: '#8a5a32', stats: [S('defense', 1)] },
  ironhelm:     { kind: 'helmet', name: 'Iron helm', level: 35, color: '#8d939a', stats: [S('defense', 2)] },
  deephelm:     { kind: 'helmet', name: 'Deepstone helm', level: 90, color: '#3f4850', stats: [S('defense', 3), S('statusResist_physical', 0.1)] },
  jerkin:       { kind: 'chest', name: 'Padded jerkin', level: 0, color: '#a07a4a', stats: [S('defense', 1)] },
  leathervest:  { kind: 'chest', name: 'Leather vest', level: 15, color: '#6e4626', stats: [S('defense', 2)] },
  chainmail:    { kind: 'chest', name: 'Chain shirt', level: 40, color: '#9aa3ab', stats: [S('defense', 3)] },
  ironplate:    { kind: 'chest', name: 'Iron cuirass', level: 75, color: '#7c858e', stats: [S('defense', 4)] },
  umbriteplate: { kind: 'chest', name: 'Umbrite cuirass', level: 120, color: '#5a3a8a', stats: [S('defense', 6)] },
  workgloves:   { kind: 'gloves', name: 'Work gloves', level: 0, color: '#c9a46a', stats: [S('energyCost', -0.03, 'addPct')] },
  grippers:     { kind: 'gloves', name: 'Leather grips', level: 15, color: '#6e4626', stats: [S('attackSpeed', 0.03, 'addPct')] },
  ironfists:    { kind: 'gloves', name: 'Iron gauntlets', level: 50, color: '#8d939a', stats: [S('attackMult', 0.05, 'addPct')] },
  deftgloves:   { kind: 'gloves', name: 'Deft gloves', level: 90, color: '#3a6a5a', stats: [S('critChance', 0.03)] },
  shellcharm:   { kind: 'amulet', name: 'Shell charm', level: 0, color: '#f2e2bc', stats: [S('luck', 0.01)] },
  ambertooth:   { kind: 'amulet', name: 'Amber tooth', level: 20, color: '#e9862a', stats: [S('maxEnergy', 20)] },
  serpentfang:  { kind: 'amulet', name: 'Serpent fang', level: 30, color: '#5a9a38', stats: [S('resist_poison', 0.15)] },
  emberlocket:  { kind: 'amulet', name: 'Ember locket', level: 60, color: '#c8352f', stats: [S('resist_fire', 0.15)] },
  moonpendant:  { kind: 'amulet', name: 'Moon pendant', level: 90, color: '#9fd3f2', stats: [S('healReceived', 0.1, 'addPct')] },
  woodshield:   { kind: 'offhand', sub: 'shield', name: 'Wooden buckler', level: 0, color: '#8a5a32', stats: [S('defense', 1), S('blockChance', 0.05)] },
  ironshield:   { kind: 'offhand', sub: 'shield', name: 'Iron shield', level: 40, color: '#8d939a', stats: [S('defense', 2), S('blockChance', 0.08)] },
  towershield:  { kind: 'offhand', sub: 'shield', name: 'Tower shield', level: 90, color: '#5c6670', stats: [S('defense', 3), S('blockChance', 0.12), S('moveSpeed', -0.05, 'addPct')] },
  fieldguide:   { kind: 'offhand', sub: 'tome', name: 'Field guide', level: 10, color: '#5a7a3a', stats: [S('xpMult', 0.05, 'addPct')] },
  scholarstome: { kind: 'offhand', sub: 'tome', name: "Scholar's tome", level: 60, color: '#4a3a8a', stats: [S('xpMult', 0.08, 'addPct'), S('critChance', 0.02)] },
  venomgland:   { kind: 'offhand', sub: 'catalyst', name: 'Venom gland', level: 30, color: '#5a9a38', adds: { type: 'poison', share: 0.15 }, stats: [] },
  embercore:    { kind: 'offhand', sub: 'catalyst', name: 'Ember core', level: 50, color: '#e9862a', adds: { type: 'fire', share: 0.15 }, stats: [] },
  frostshard:   { kind: 'offhand', sub: 'catalyst', name: 'Frost shard', level: 50, color: '#9fd3f2', adds: { type: 'frost', share: 0.15 }, stats: [] },
  stormglass:   { kind: 'offhand', sub: 'catalyst', name: 'Storm glass', level: 90, color: '#e9e070', adds: { type: 'shock', share: 0.2 }, stats: [] },
  parryingdirk: { kind: 'offhand', sub: 'dagger', name: 'Parrying dirk', level: 20, color: '#d7dce2', stats: [S('attackSpeed', 0.05, 'addPct'), S('critChance', 0.02)] },
};
export const GEAR_BASES = Object.freeze({
  ...Object.fromEntries(Object.entries(WEAPONS).map(([k, w]) => [k, own({ kind: 'weapon', name: w.name, hands: handsOf(k, w), weapon: k, stats: own([]) })])),
  ...Object.fromEntries(Object.entries(RINGS).map(([k, r]) => [k, own({ kind: 'ring', name: r.name, hands: 0, ring: k, stats: own([]) })])),
  ...Object.fromEntries(Object.entries(CLOTHES).filter(([, c]) => c.slot === 'shoes' && c.def).map(([k, c]) => [k, own({ kind: 'boots', name: c.name, hands: 0, look: k, grip: !!c.grip, stats: own([own(['defense', 'flat', c.def])]) })])),
  ...Object.fromEntries(Object.entries(TRINKETS).map(([k, t]) => [k, own({ kind: 'trinket', name: t.name, hands: 0, trinket: k, stats: own([]) })])),
  ...Object.fromEntries(Object.entries(ARMOR).map(([k, a]) => [k, own({ hands: 0, ...a, ...(a.adds ? { adds: own({ ...a.adds }) } : {}), stats: own(a.stats.map(own)) })])),
});
export const isGear = (k) => Object.prototype.hasOwnProperty.call(GEAR_BASES, k);
