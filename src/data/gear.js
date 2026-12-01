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
const handsOf = (k, w) => (w.kind === 'club' || TWO_HANDS.has(k) ? 2 : 1);

const own = (o) => Object.freeze(o);
export const GEAR_BASES = Object.freeze({
  ...Object.fromEntries(Object.entries(WEAPONS).map(([k, w]) => [k, own({ kind: 'weapon', name: w.name, hands: handsOf(k, w), weapon: k, stats: own([]) })])),
  ...Object.fromEntries(Object.entries(RINGS).map(([k, r]) => [k, own({ kind: 'ring', name: r.name, hands: 0, ring: k, stats: own([]) })])),
  ...Object.fromEntries(Object.entries(CLOTHES).filter(([, c]) => c.slot === 'shoes' && c.def).map(([k, c]) => [k, own({ kind: 'boots', name: c.name, hands: 0, look: k, grip: !!c.grip, stats: own([own(['defense', 'flat', c.def])]) })])),
  ...Object.fromEntries(Object.entries(TRINKETS).map(([k, t]) => [k, own({ kind: 'trinket', name: t.name, hands: 0, trinket: k, stats: own([]) })])),
});
export const isGear = (k) => Object.prototype.hasOwnProperty.call(GEAR_BASES, k);
