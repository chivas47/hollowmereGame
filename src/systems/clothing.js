// Clothing: the wardrobe (G.S.wardrobe: piece key -> true), what you wear (G.S.outfit: slot -> key or
// null for the look from the new game screen), dyes (G.S.dyes: piece key -> colour), and the stations
// in the farmhouse: the sewing machine (weave cloth, tailor), the dye pots and mannequins.
import { gainClothes } from './gear.js';   // v398
import { G, mapNow, me } from '../core/game.js';
import { buff } from './buffs.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addEntities } from '../core/registry.js';
import { ITEMS } from '../data/items.js';
import { CLOTHES, CLOTH, DYEABLE } from '../data/clothing.js';
import { FURNITURE } from '../data/furniture.js';
import { playerPal } from '../data/profile.js';
import { drawPerson } from '../render/sprites.js';
import { placeKey, parsePlaceKey } from './world.js';
import { casterOf } from './castshadows.js';   // roadmap 179: the shadow under it

export const pieceColor = (k) => G.S.dyes?.[k] || CLOTHES[k].color;
// The colour an item can dye with: crops, fruit and fish have one.
export const dyeOf = (item) => ITEMS[item]?.color || null;
// Clothing that a given item tailors into.
export const tailorsInto = (item) => Object.keys(CLOTHES).find((k) => CLOTHES[k].from === item) || null;
export const defense = () => buff('defense');   // v35: food buffs add defense; v398: boots are gear, their defense a modifier like any (systems/gear.js)

// The palette drawPerson() uses for someone in this outfit.
export function outfitPal(profile, outfit = {}) {
  const pal = playerPal(profile), hat = CLOTHES[outfit.hat];
  const shirt = CLOTHES[outfit.shirt];
  if (shirt?.style) Object.assign(pal, { outfit: shirt.style, acc: pieceColor(outfit.shirt) });   // v224: a cardigan over your shirt
  else if (shirt) pal.shirt = pieceColor(outfit.shirt);
  const jacket = CLOTHES[outfit.jacket], pants = CLOTHES[outfit.pants];   // 180e1
  if (jacket?.style) Object.assign(pal, { jacket: jacket.style, acc: pieceColor(outfit.jacket) });
  if (pants?.style) Object.assign(pal, { outfit: pants.style, [pants.style === 'dress' ? 'shirt' : 'pants']: pieceColor(outfit.pants) });
  else if (pants) pal.pants = pieceColor(outfit.pants);
  if (CLOTHES[outfit.shoes]) pal.shoes = pieceColor(outfit.shoes);
  const acc = CLOTHES[outfit.accessory];
  if (acc?.kind) pal[acc.kind] = pieceColor(outfit.accessory);   // v225: a scarf or a satchel
  if (outfit.hat === null) { pal.hat = null; }
  else if (hat) Object.assign(pal, { hat: hat.color, band: hat.band || hat.color, hatStyle: hat.style });
  return pal;
}

on('game:loaded', () => {
  const S = me();
  S.wardrobe ||= { straw: true };
  S.outfit = { shirt: null, jacket: null, pants: null, hat: 'straw', shoes: null, accessory: null, ...(S.outfit || {}) };   // 180e1: jacket   // v225: accessory; a save that never had a hat field wore the straw hat (new farms start with hat: null)
  S.dyes ||= {};
});

export function weaveCloth(n = 1) {
  const S = me(), need = CLOTH.fiber * n;
  if (S.bag.fiber < need) { notify(`Cloth takes ${CLOTH.fiber} fiber. Cut weeds for more.`); return false; }
  S.bag.fiber -= need; S.bag.cloth = (S.bag.cloth || 0) + n;
  emit('sfx', 'place');
  notify(`Wove ${n} cloth.`);
  changed();
  return true;
}

export function tailor(item) {
  const S = me(), k = tailorsInto(item);
  if (!k || S.wardrobe[k] || !(S.bag.cloth > 0) || !(S.bag[item] > 0)) return false;
  if (item === 'cloth' && S.bag.cloth < 2) return false;
  S.bag.cloth--; S.bag[item]--; gainClothes(k);   // v398: boots are gear too
  emit('sfx', 'levelup');
  notify(`You sewed a ${CLOTHES[k].name}.`);
  changed();
  return true;
}

export function wear(slot, k) {
  const S = me();
  if (k && (!S.wardrobe[k] || CLOTHES[k].slot !== slot)) return false;
  S.outfit[slot] = k; changed(); return true;
}

export function dye(k, item) {
  const S = me(), c = dyeOf(item);
  if (!S.wardrobe[k] || !DYEABLE.includes(CLOTHES[k].slot) || !c || !(S.bag[item] > 0)) return false;
  S.bag[item]--; S.dyes[k] = c;
  notify(`Dyed the ${CLOTHES[k].name.toLowerCase()} the colour of ${ITEMS[item].name.toLowerCase()}.`);
  changed();
  return true;
}

// Mannequins wear a copy of an outfit.
export function dressMannequin(x, y) {
  const p = G.S.placed[placeKey('house', x, y)];
  if (!p) return false;
  p.outfit = { ...G.S.outfit }; changed(); notify('The mannequin wears your outfit now.');
  return true;
}

// Facing a station opens it. Priority 73: above the pick-up dialog for placed things (72).
addInteraction(73, ({ tx, ty, mapId }) => {
  if (mapId !== 'house') return false;
  const p = G.S.placed[placeKey('house', tx, ty)], st = FURNITURE[p?.kind]?.station;
  if (!st) return false;
  emit(`ui:${st}`, { x: tx, y: ty });
  return true;
});

// The outfit on each mannequin, drawn over its stand.
addEntities(() => (mapNow() !== 'house' ? [] : Object.entries(G.S.placed).filter(([k, p]) => p.kind === 'mannequin' && p.outfit && k.startsWith('house:'))
  .map(([k, p]) => { const { x, y } = parsePlaceKey(k); return { y: (y + 1) * T - 2, shadow: casterOf('person', x * T + 8, y * T + 13), draw: (c) => drawPerson(c, x * T + 8, y * T + 13, 'down', false, 0, { ...outfitPal(G.S.profile, p.outfit), skin: '#d9c39a', hair: '#d9c39a' }) }; })));
