// Roadmap 180f: saved outfits. Up to OUTFIT_SLOTS outfits (G.S.outfits: [{ name, pieces, adorn }] or null), each what you
// wore when you saved it: a piece per wardrobe slot (data/clothing.js SLOTS) and your glasses and jewellery (180e3, from
// G.S.profile.look). Wear one at a placed wardrobe or the bag's Wardrobe tab. G.S.seasonOutfits: season -> slot index,
// an outfit put on at the first morning of that season (systems/days.js season:changed).
// Stardew has no saved outfits (its wardrobe is the dresser); the count follows the dresser's handful of mannequins.
import { G, me, lookOwner } from '../core/game.js';
import { on, changed, notify } from '../core/events.js';
import { CLOTHES, SLOTS } from '../data/clothing.js';
import { SEASONS } from '../data/seasons.js';
import { ADORN } from './clothing.js';
import { asFarmer } from './partner.js';

export const OUTFIT_SLOTS = 6;
export const OUTFIT_NAME_MAX = 20;
const ADORN_KEYS = Object.keys(ADORN);
const ownedPiece = (S, slot, k) => k === null || (CLOTHES[k]?.slot === slot && !!S.wardrobe[k]);

// Keeps saved outfits to their shape: slots by index, each piece one of its slot's or none, names short.
export function cleanOutfits(S) {
  const raw = Array.isArray(S.outfits) ? S.outfits : [];
  S.outfits = Array.from({ length: OUTFIT_SLOTS }, (_, i) => {
    const o = raw[i];
    if (!o || typeof o !== 'object') return null;
    const pieces = Object.fromEntries(Object.keys(SLOTS).map((slot) => [slot, CLOTHES[o.pieces?.[slot]]?.slot === slot ? o.pieces[slot] : null]));
    const adorn = Object.fromEntries(ADORN_KEYS.filter((k) => o.adorn && k in o.adorn).map((k) => [k, o.adorn[k]]));
    return { name: String(o.name || `Outfit ${i + 1}`).slice(0, OUTFIT_NAME_MAX), pieces, adorn };
  });
  const so = S.seasonOutfits && typeof S.seasonOutfits === 'object' ? S.seasonOutfits : {};
  S.seasonOutfits = Object.fromEntries(SEASONS.filter((s) => S.outfits[so[s]]).map((s) => [s, so[s]]));
}

// Saves what you have on into slot i (over what was there; the name is kept unless one is given).
export function saveOutfit(i, name) {
  const S = me();
  if (!(i >= 0 && i < OUTFIT_SLOTS)) return false;
  const look = lookOwner()?.look || {};
  S.outfits[i] = { name: String(name || S.outfits[i]?.name || `Outfit ${i + 1}`).slice(0, OUTFIT_NAME_MAX),
    pieces: Object.fromEntries(Object.keys(SLOTS).map((slot) => [slot, S.outfit[slot] || null])),
    adorn: Object.fromEntries(ADORN_KEYS.filter((k) => k in look).map((k) => [k, look[k]])) };
  notify(`Saved as ${S.outfits[i].name}.`);
  changed();
  return true;
}

// Puts on saved outfit i. A piece no longer in the wardrobe leaves that slot as it is. quiet: no notice.
export function wearOutfit(i, quiet = false) {
  const S = me(), o = S.outfits[i];
  if (!o) return false;
  for (const [slot, k] of Object.entries(o.pieces)) if (ownedPiece(S, slot, k)) S.outfit[slot] = k;
  const own = lookOwner();
  if (own?.look) Object.assign(own.look, o.adorn);
  if (!quiet) notify(`You put on ${o.name}.`);
  changed();
  return true;
}

export function renameOutfit(i, name) {
  const S = me(), o = S.outfits[i], n = String(name || '').trim().slice(0, OUTFIT_NAME_MAX);
  if (!o || !n) return false;
  o.name = n; changed(); return true;
}

export function forgetOutfit(i) {
  const S = me();
  if (!S.outfits[i]) return false;
  S.outfits[i] = null;
  for (const s of Object.keys(S.seasonOutfits)) if (S.seasonOutfits[s] === i) delete S.seasonOutfits[s];
  changed();
  return true;
}

// The outfit put on at the first morning of a season (i null: none).
export function setSeasonOutfit(season, i) {
  const S = me();
  if (!SEASONS.includes(season) || (i !== null && !S.outfits[i])) return false;
  if (i === null) delete S.seasonOutfits[season]; else S.seasonOutfits[season] = i;
  changed();
  return true;
}

// 447: each farmer's own (core/game.js OWN_STATS), farmer two's also while they are not playing, without a word.
on('game:loaded', () => { cleanOutfits(G.S); cleanOutfits(G.S.partner); });
const dressFor = (to, quiet) => {
  const S = me(), i = S.seasonOutfits?.[to];
  if (i === undefined || !S.outfits?.[i]) return;
  wearOutfit(i, true);
  if (!quiet) notify(`A new season: you dress in ${S.outfits[i].name}.`);
};
on('season:changed', ({ to }) => { dressFor(to); asFarmer('p2', () => dressFor(to, !G.P2)); });
