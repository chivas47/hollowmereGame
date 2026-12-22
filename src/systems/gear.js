// Weapons, rings, boots, trinkets and mine finds (v36). v398 (roadmap 128a): all of them are gear: item instances in
// G.S.gear.items { uid: { base, rarity, level, affixes } }, worn by slot in G.S.gear.worn (data/gear.js GEAR_SLOTS).
// A piece's uid keys everything kept about it (the forge's gems, enchantments, tiers and kills); pieces from before
// v398 kept their old key as their uid, so those records carry on. Worn gear feeds the status system's calculator
// (each worn piece's base stats and affixes are modifiers), so defense, speed and the rest add up in one place.
// Floors in FLOOR_FINDS give their find in a treasure chest (systems/treasure.js); monsters rarely drop from DROP_POOL.
import { G, me } from '../core/game.js';
import { changed, notify } from '../core/events.js';
import { WEAPONS, WEAPON_KINDS, RINGS } from '../data/weapons.js';
import { WEAPON_TIERS } from '../data/guild.js';
import { CLOTHES } from '../data/clothing.js';
import { GEAR_BASES, GEAR_SLOTS, SLOT_KIND, GEAR_BAG, slotsFor, isGear } from '../data/gear.js';
import { keyName } from '../core/controls.js';
import { addModifierSource, value } from './status/index.js';
import { has } from './professions.js';
import { TRINKETS } from '../data/forge.js';
import { ATTRIBUTES } from '../data/attributes.js';
import { SLOT_NAMES, RARITY_NAMES } from '../data/gear.js';
import { SALVAGE } from '../data/affixes.js';
import { DAMAGE_TYPES } from '../data/damage.js';
import { addItem } from './quality.js';

// ---- Pieces and slots ----
const gear = () => G.S.gear;
export const pieces = () => gear().items;
export const piece = (uid) => gear().items[uid] || null;
export const baseOf = (uid) => GEAR_BASES[piece(uid)?.base] || null;
export const wornIn = (slot) => gear().worn[slot] || null;
export const wornBase = (slot) => piece(wornIn(slot))?.base || null;
export const isWorn = (uid) => GEAR_SLOTS.some((s) => gear().worn[s] === uid);
export const carried = () => Object.keys(pieces()).filter((u) => !isWorn(u));
export const owns = (base) => Object.values(pieces()).some((p) => p.base === base);
export const firstOf = (base, free = false) => Object.keys(pieces()).find((u) => pieces()[u].base === base && (!free || !isWorn(u))) || null;

// A new piece of `base`: its uid is the base's key, or key#2, key#3 for a second one. v401: with the gear bag full
// (Nuno: never lose a piece) it waits at the lost and found in the town hall (G.S.gear.lost) and LOST is returned.
export const LOST = 'lost';
export function giveGear(base, { rarity = 'common', level = 1, affixes = [] } = {}) {
  if (!isGear(base)) return null;
  if (carried().length >= GEAR_BAG) {
    gear().lost.push({ base, rarity, level, affixes: affixes.map((a) => ({ ...a })) });
    notify(`Your gear bag is full (${GEAR_BAG}): the ${GEAR_BASES[base].name.toLowerCase()} waits for you at the lost and found in the town hall.`);
    changed();
    return LOST;
  }
  let uid = base;
  for (let n = 2; pieces()[uid]; n++) uid = `${base}#${n}`;
  pieces()[uid] = { base, rarity, level, affixes: affixes.map((a) => ({ ...a })) };
  if (GEAR_BASES[base].look) G.S.wardrobe[GEAR_BASES[base].look] = true;   // boots: their look in the wardrobe too
  changed();
  return uid;
}

// Wears a piece in its slot (a ring: the first free ring slot, else the second). A two-handed main hand takes the off
// hand back to the bag; an off hand cannot go on while a two-handed weapon is held. Returns the slot, or null.
export function equip(uid, slot = null) {
  const p = piece(uid), b = baseOf(uid);
  if (!p || !b) return null;
  const fits = slotsFor(b.kind === 'weapon' ? 'weapon' : b.kind);
  if (slot && !fits.includes(slot)) return null;
  const was = GEAR_SLOTS.find((s) => gear().worn[s] === uid);
  if (was && (!slot || slot === was)) return was;
  const to = slot || fits.find((s) => !gear().worn[s]) || fits[fits.length - 1];
  if (to === 'offHand' && baseOf(wornIn('mainHand'))?.hands === 2) { notify('Your weapon takes both hands.'); return null; }
  if (was) gear().worn[was] = null;
  gear().worn[to] = uid;
  if (to === 'mainHand' && b.hands === 2) gear().worn.offHand = null;
  changed();
  return to;
}
// Takes a piece off (back to the bag). The main hand always holds a weapon: change it, never empty it.
export function unequip(slot) {
  if (!gear().worn[slot] || slot === 'mainHand') return false;
  if (carried().length >= GEAR_BAG) { notify(`Your gear bag is full (${GEAR_BAG}).`); return false; }
  gear().worn[slot] = null; changed();
  return true;
}

// Every worn piece's base stats and affixes, as modifiers (systems/status/modifiers.js).
addModifierSource((owner, attr, push) => {
  if (owner !== 'player' || !G.S.gear) return;
  for (const slot of GEAR_SLOTS) {
    const p = piece(gear().worn[slot]);
    if (!p) continue;
    for (const [a, op, v] of GEAR_BASES[p.base]?.stats || []) if (a === attr) push(op, v);
    for (const af of p.affixes || []) if (af.attr === attr) push(af.op || 'flat', af.value);
  }
});

// ---- The weapon in hand (hotbar slot 5) ----
export const weaponKey = (uid) => baseOf(uid)?.weapon || null;   // a weapon piece's key in data/weapons.js
export const mainUid = () => wornIn('mainHand') || 'oldblade';
export const heldWeapon = () => weaponKey(mainUid()) || 'oldblade';   // the weapon's key in data/weapons.js (its art, its kind)
export const weapon = () => WEAPONS[heldWeapon()] || WEAPONS.oldblade;
export const weaponPieces = () => Object.keys(pieces()).filter((u) => baseOf(u)?.kind === 'weapon');
// v282 (roadmap 93c): a weapon's tier (0 to 3), its damage multiplier, and its name with the tier ("Honed old blade").
export const tierOf = (uid = mainUid()) => Math.max(0, Math.min(WEAPON_TIERS.length, G.S.weaponTier?.[uid] || 0));
export const tierMult = (uid = mainUid()) => 1 + (WEAPON_TIERS[tierOf(uid) - 1]?.damage || 0);
export const tierDamage = (uid = mainUid()) => Math.round((WEAPONS[weaponKey(uid)]?.damage || 0) * tierMult(uid) * 10) / 10;
export const weaponLabel = (uid = mainUid()) => { const t = tierOf(uid), n = baseOf(uid)?.name || uid; return t ? `${WEAPON_TIERS[t - 1].name} ${n.toLowerCase()}` : n; };
export const weaponKind = () => WEAPON_KINDS[weapon().kind];
export function chooseWeapon(uid) { return equip(uid, 'mainHand') === 'mainHand'; }

// ---- Rings, boots, the trinket ----
export const ringsWorn = () => [wornBase('ring1'), wornBase('ring2')];
// v251: a ring with counts (the umbrite band) is worn as each ring it stands for too.
export const wearing = (id) => ringsWorn().some((r) => r === id || RINGS[r]?.counts?.includes(id));
export const hasRing = (id) => ringsWorn().includes(id);   // that very ring, not one counting as it
export const trinketWorn = () => baseOf(wornIn('trinket'))?.trinket || null;
export const grips = () => !!baseOf(wornIn('boots'))?.grip;   // v369: the ice cleats
export const elementalHit = () => baseOf(wornIn('offHand'))?.adds || null;   // v402: a catalyst's { type, share }
// Wears the first carried piece of a ring or trinket by its base key; takes ring slot 0 or 1 off.
export const wearRing = (key) => { const u = firstOf(key, true); return !!(u && RINGS[key] && equip(u)); };
export const removeRing = (i) => unequip(i ? 'ring2' : 'ring1');
export const wearTrinket = (key) => { const u = firstOf(key, true); return !!(u && baseOf(u)?.kind === 'trinket' && equip(u, 'trinket')); };
export const removeTrinket = () => unequip('trinket');

// Clothes gained (sewn, bought, found): their look in the wardrobe, and boots also as gear. False if already owned.
export function gainClothes(key) {
  const S = me();
  if (S.wardrobe[key] && (!isGear(key) || owns(key))) return false;
  S.wardrobe[key] = true;
  if (isGear(key) && !owns(key)) giveGear(key);
  changed();
  return true;
}

// Gives a weapon, ring, trinket or clothes; says what it was. Returns false for a weapon or clothes you already have.
export function giveFind(key, how = 'You found') {
  const b = GEAR_BASES[key];
  if (b?.kind === 'weapon' || b?.kind === 'ring' || b?.kind === 'trinket') {
    if (b.kind === 'weapon' && owns(key)) return false;
    const got = giveGear(key);
    if (!got) return false;
    if (got === LOST) return true;   // the lost and found has it, and said so
    notify(`${how} a ${b.name.toLowerCase()}! ${b.kind === 'weapon' ? 'Choose your weapon' : 'Wear it'} in the bag (${keyName('bag')}).`);
  } else if (CLOTHES[key]) {
    if (!gainClothes(key)) return false;
    notify(`${how} ${CLOTHES[key].name.toLowerCase()}! Wear them from the bag (${keyName('bag')}).`);
  } else return false;
  changed();
  return true;
}
// v37: floor finds now wait in a treasure chest on their floor (systems/treasure.js).

// ---- v39: the forge's gems and enchantments (kept on top of affixes: Nuno, 128) ----
// G.S.forged[uid] = { gem: n }; G.S.weaponEnch[uid] = enchant; G.S.toolEnch[tool] = enchant.
export const gemsOn = (uid = mainUid()) => G.S.forged[uid] || {};
export const gemCount = (uid = mainUid()) => Object.values(gemsOn(uid)).reduce((a, n) => a + n, 0);
const g = (gem) => gemsOn()[gem] || 0;
export const weaponEnchant = () => G.S.weaponEnch[mainUid()] || null;
// Multipliers and additions the forge puts on the weapon in use.
export const forgeBonus = () => ({
  damage: 1 + 0.1 * g('heartstone'),
  crit: 0.04 * g('tidestone'),
  critPower: 1 + 0.25 * g('frosttear'),
  speed: 1 - 0.1 * g('emberquartz'),
  knock: 1 + 0.25 * g('violet'),
  defense: g('ambergem'),
});
export { SLOT_KIND };

// ---- v401 (roadmap 128b): salvaging, and gear waiting at the lost and found ----
// A carried piece broken down into cinder shards (data/affixes.js SALVAGE, by rarity). Returns how many, or 0.
export function salvage(uid) {
  const p = piece(uid);
  if (!p || isWorn(uid)) return 0;
  const n = SALVAGE[p.rarity] || 1, S = me();
  removePiece(uid);
  addItem('cinder', n);
  changed();
  return n;
}
// v403: a carried piece leaves for good (salvaged or sold): it and everything kept about it.
export function removePiece(uid) {
  delete gear().items[uid];
  for (const k of ['forged', 'weaponEnch', 'weaponTier', 'weaponKills']) if (me()[k]) delete me()[k][uid];
  changed();
}
export const lostGear = () => gear().lost;
// Takes the i-th piece waiting at the lost and found back into the gear bag, if there is room.
export function claimLostGear(i) {
  const p = gear().lost[i];
  if (!p || carried().length >= GEAR_BAG) return false;
  gear().lost.splice(i, 1);
  return !!giveGear(p.base, p);
}

// ---- v399 (roadmap 128c): critical hits, and what a piece says about itself (the equipment screen) ----
export const critChance = () => (has('scout') ? 0.1 : 0) + (wearing('tidering') ? 0.1 : 0) + forgeBonus().crit + value('critChance');
export const critPower = () => (has('desperado') ? 3 : 2) * (wearing('mossring') ? 1.5 : 1) * forgeBonus().critPower * value('critPower');

const OFFHAND_WORDS = { shield: 'Shield', tome: 'Tome', catalyst: 'Catalyst', dagger: 'Off-hand dagger' };
const KIND_WORDS = { sword: 'Sword', dagger: 'Dagger', club: 'Hammer', staff: 'Staff' };
const signed = (n) => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;   // v401: an affix may lower (less energy cost)
const statText = ([attr, op, v]) => {
  const n = ATTRIBUTES[attr]?.name || attr;
  return op === 'flat' && ATTRIBUTES[attr]?.kind !== 'chance' ? `${signed(v)} ${n}` : `${signed(Math.round(v * 100))}% ${n}`;
};
// { uid, name, rarity, rarityName, type, slot, lines: [{ text, kind: 'base' | 'affix' | 'special' }] }
export function describePiece(uid) {
  const p = piece(uid), b = baseOf(uid);
  if (!p || !b) return null;
  const lines = [];
  let type = b.sub ? OFFHAND_WORDS[b.sub] : SLOT_NAMES[slotsFor(b.kind)[0]];   // v402: an off hand by what it is
  if (b.kind === 'weapon') {
    const w = WEAPONS[b.weapon];
    type = `${b.hands === 2 ? 'Two-handed' : 'One-handed'} ${(KIND_WORDS[w.kind] || w.kind).toLowerCase()}`;
    lines.push({ text: `${tierDamage(uid)} damage`, kind: 'base' });
    if (w.slow) lines.push({ text: 'Slow', kind: 'base' });
    if (w.undead) lines.push({ text: `Hits the dead ${Math.round((w.undead - 1) * 100)}% harder`, kind: 'special' });
    const gems = Object.entries(gemsOn(uid)).filter(([, n]) => n);
    if (gems.length) lines.push({ text: `Forged: ${gems.map(([k, n]) => `${n} ${k}`).join(', ')}`, kind: 'special' });
    if (G.S.weaponEnch[uid]) lines.push({ text: `Enchanted: ${G.S.weaponEnch[uid]}`, kind: 'special' });
  }
  for (const st of b.stats) lines.push({ text: statText(st), kind: 'base' });
  if (b.grip) lines.push({ text: 'No sliding on ice', kind: 'special' });
  if (b.adds) lines.push({ text: `+${Math.round(b.adds.share * 100)}% of each hit as ${DAMAGE_TYPES[b.adds.type].name} damage`, kind: 'special' });   // v402
  for (const a of p.affixes) lines.push({ text: statText([a.attr, a.op || 'flat', a.value]), kind: 'affix' });
  if (b.ring) lines.push({ text: RINGS[b.ring].desc, kind: 'special' });
  if (b.trinket) lines.push({ text: TRINKETS[b.trinket].desc, kind: 'special' });
  return { uid, name: b.kind === 'weapon' ? weaponLabel(uid) : b.name, rarity: p.rarity, rarityName: RARITY_NAMES[p.rarity] || p.rarity, level: p.level, type, slot: slotsFor(b.kind)[0], lines, salvage: SALVAGE[p.rarity] || 1 };
}
// What wearing uid would change against what is worn in its slot (for a ring, the ring it would replace):
// [{ label, delta, better, pct }] (pct: a share, shown as a percentage), or null when the slot is empty or it is the piece worn.
export function compareWith(uid) {
  const b = baseOf(uid);
  if (!b) return null;
  const fits = slotsFor(b.kind), slot = fits.find((s) => !wornIn(s)) ? null : fits[fits.length - 1];
  const other = slot ? wornIn(slot) : null;
  if (!other || other === uid || isWorn(uid)) return null;
  const out = [], ob = baseOf(other);
  if (b.kind === 'weapon') { const d = Math.round((tierDamage(uid) - tierDamage(other)) * 10) / 10; if (d) out.push({ label: 'damage', delta: d, better: d > 0, pct: false }); }
  const sum = (u, attr) => [...baseOf(u).stats.filter(([a]) => a === attr).map(([, , v]) => v), ...piece(u).affixes.filter((a) => a.attr === attr).map((a) => a.value)].reduce((x, y) => x + y, 0);
  const attrs = new Set([...b.stats.map(([a]) => a), ...ob.stats.map(([a]) => a), ...piece(uid).affixes.map((a) => a.attr), ...piece(other).affixes.map((a) => a.attr)]);
  // v402: a catalyst's share of each blow as its element (gained, lost, or a different element)
  const share = (bb, type) => (bb.adds?.type === type ? bb.adds.share : 0);
  for (const type of new Set([b.adds?.type, ob.adds?.type].filter(Boolean))) {
    const d = Math.round((share(b, type) - share(ob, type)) * 100) / 100;
    if (d) out.push({ label: `of each hit as ${DAMAGE_TYPES[type].name}`, delta: d, better: d > 0, pct: true });
  }
  for (const a of attrs) { const d = Math.round((sum(uid, a) - sum(other, a)) * 100) / 100; if (d) out.push({ label: (ATTRIBUTES[a]?.name || a).toLowerCase(), delta: d, better: a === 'energyCost' ? d < 0 : d > 0, pct: ATTRIBUTES[a]?.kind !== 'level' }); }   // less energy cost is better
  return { against: describePiece(other).name, changes: out };
}
