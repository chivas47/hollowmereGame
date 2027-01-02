// Clothing: the wardrobe (G.S.wardrobe: piece key -> true), what you wear (G.S.outfit: slot -> key or
// null for the look from the new game screen), dyes (G.S.dyes: piece key -> colour), and the stations
// in the farmhouse: the sewing machine (weave cloth, tailor), the dye pots and mannequins.
import { gainClothes } from './gear.js';   // v398
import { G, mapNow, me, lookOwner } from '../core/game.js';
import { buff } from './buffs.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addEntities } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { ITEMS } from '../data/items.js';
import { CLOTHES, CLOTH, DYEABLE } from '../data/clothing.js';
import { FURNITURE } from '../data/furniture.js';
import { playerPal, LOOKS } from '../data/profile.js';
import { PATTERNS, GLASSES, EARRINGS, NECKLACES, DRESSES } from '../data/people.js';
import { drawPerson } from '../render/sprites.js';
import { placedHere } from './world.js';
import { placeKey } from '../core/tilekey.js';
import { casterOf } from './castshadows.js';   // roadmap 179: the shadow under it
import { addItem } from './quality.js';
import { an } from '../core/format.js';

export const pieceColor = (k) => G.S.dyes?.[k] || CLOTHES[k].color;
// 180e2: a piece's pattern (G.S.patterns: piece key -> PATTERNS key), put on at the dye pots for one cloth.
export const piecePattern = (k) => G.S.patterns?.[k] || '';
export const PATTERNABLE = ['shirt', 'jacket', 'pants'];
export const PATTERN_COST = { cloth: 1 };
// The colour an item can dye with: crops, fruit and fish have one.
export const dyeOf = (item) => ITEMS[item]?.color || null;
// Clothing that a given item tailors into.
export const tailorsInto = (item) => Object.keys(CLOTHES).find((k) => CLOTHES[k].from === item) || null;
export const defense = () => buff('defense');   // v35: food buffs add defense; v398: boots are gear, their defense a modifier like any (systems/gear.js)

// The palette drawPerson() uses for someone in this outfit.
export function outfitPal(profile, outfit = {}) {
  const pal = playerPal(profile), hat = CLOTHES[outfit.hat];
  const shirt = CLOTHES[outfit.shirt];
  if (shirt) Object.assign(pal, { shirt: pieceColor(outfit.shirt), shirtPattern: piecePattern(outfit.shirt), top: shirt.style });   // 249: its own cut
  const jacket = CLOTHES[outfit.jacket], pants = CLOTHES[outfit.pants];   // 180e1
  if (jacket?.style) Object.assign(pal, { jacket: jacket.style, acc: pieceColor(outfit.jacket), accPattern: piecePattern(outfit.jacket) });
  const legs = DRESSES.includes(pants?.style) ? 'shirt' : 'pants';   // a dress colours (and patterns) the shirt too
  if (pants) Object.assign(pal, { [legs]: pieceColor(outfit.pants), [`${legs}Pattern`]: piecePattern(outfit.pants) }, pants.style ? { outfit: pants.style } : {});
  if (CLOTHES[outfit.shoes]) Object.assign(pal, { shoes: pieceColor(outfit.shoes), footwear: CLOTHES[outfit.shoes].style });   // 265: its own cut
  const acc = CLOTHES[outfit.accessory];
  if (acc?.kind) pal[acc.kind] = pieceColor(outfit.accessory);   // v225: a scarf or a satchel
  if (outfit.hat === null) { pal.hat = null; }
  else if (hat) Object.assign(pal, { hat: hat.color, band: hat.band || hat.color, hatStyle: hat.style });
  return pal;
}

// You as you are drawn in the world: your outfit, or what a scene has you wear (461: G.cut.wear, systems/cutscene.js).
export function yourLook() {
  const pal = outfitPal(G.S.profile, me().outfit);
  return G.cut?.wear ? { ...pal, ...G.cut.wear(pal) } : pal;
}

on('game:loaded', () => {
  const S = me();
  S.wardrobe ||= { straw: true };
  S.outfit = { shirt: null, jacket: null, pants: null, hat: 'straw', shoes: null, accessory: null, ...(S.outfit || {}) };   // 180e1: jacket   // v225: accessory; a save that never had a hat field wore the straw hat (new farms start with hat: null)
  S.dyes ||= {};
  S.patterns ||= {};   // 180e2
});

export function weaveCloth(n = 1) {
  const S = me(), need = CLOTH.fiber * n;
  if (S.bag.fiber < need) { notify(`Cloth takes ${CLOTH.fiber} fiber. Cut weeds for more.`); return false; }
  S.bag.fiber -= need; addItem('cloth', n);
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
  notify(`You sewed ${an(CLOTHES[k].name)}.`);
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

// 180e2: put a pattern on a shirt, jacket or trousers (or take it off: '' is plain, and free).
export function patternPiece(k, kind) {
  const S = me();
  if (!S.wardrobe[k] || !PATTERNABLE.includes(CLOTHES[k]?.slot) || (kind && !PATTERNS[kind]) || piecePattern(k) === (kind || '')) return false;
  if (kind && !((S.bag.cloth || 0) >= PATTERN_COST.cloth)) { notify('A pattern takes a cloth. Weave one at the sewing machine.'); return false; }
  if (kind) S.bag.cloth -= PATTERN_COST.cloth;
  if (kind) S.patterns[k] = kind; else delete S.patterns[k];
  notify(kind ? `${PATTERNS[kind].name} on the ${CLOTHES[k].name.toLowerCase()}.` : `The ${CLOTHES[k].name.toLowerCase()} is plain again.`);
  changed();
  return true;
}

// 180e3: glasses, earrings, a necklace and their colour, changed at will from the wardrobe (cosmetic, free): they are
// part of the acting farmer's look (core/game.js lookOwner), not pieces. '' takes one off.
export const ADORN = { glasses: GLASSES, earrings: EARRINGS, necklace: NECKLACES, jewelColour: null };
export function adorn(field, v) {
  const look = lookOwner()?.look;
  if (!look || !(field in ADORN)) return false;
  if (v && !(field === 'jewelColour' ? LOOKS.jewelColour.includes(v) : ADORN[field][v])) return false;
  look[field] = field === 'glasses' ? v || false : v;
  changed();
  return true;
}

// Mannequins wear a copy of an outfit.
export function dressMannequin(x, y) {
  const p = G.S.placed[placeKey('house', x, y)];
  if (!p) return false;
  p.outfit = { ...me().outfit }; changed(); notify('The mannequin wears your outfit now.');
  return true;
}

// Facing a station opens it. USE.ownUse: above the pick-up dialog for placed things (fixture).
addInteraction(USE.ownUse, ({ tx, ty, mapId }) => {
  if (mapId !== 'house') return false;
  const p = G.S.placed[placeKey('house', tx, ty)], st = FURNITURE[p?.kind]?.station;
  if (!st) return false;
  emit(`ui:${st}`, { x: tx, y: ty });
  return true;
});

// The outfit on each mannequin, drawn over its stand.
addEntities(() => (mapNow() !== 'house' ? [] : placedHere().filter(({ p }) => p.kind === 'mannequin' && p.outfit)
  .map(({ p, x, y }) => { return { y: (y + 1) * T - 2, shadow: casterOf('person', x * T + 8, y * T + 13), draw: (c) => drawPerson(c, x * T + 8, y * T + 13, 'down', false, 0, { ...outfitPal(G.S.profile, p.outfit), skin: '#d9c39a', hair: '#d9c39a' }) }; })));
