// 180g: the farmer's pronouns, traits, background and favourites (data/persona.js) at work: lines about you filled
// with your pronouns, a background's starting gift, and what neighbours say about you. Pure where it can be, so
// tests need no game.
import { PRONOUNS, DEFAULT_PRONOUNS, TRAITS, TRAIT_MAX, BACKGROUNDS, LIKES, LIKE_REMARKS, YOUR_SEASON, REMARK_CHANCE } from '../data/persona.js';
import { CROPS } from '../data/crops.js';
import { ITEMS } from '../data/items.js';
import { fmtGold } from '../core/format.js';
import { G } from '../core/game.js';
import { on } from '../core/events.js';

const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
export const pronounsOf = (profile) => PRONOUNS[profile?.pronouns] || PRONOUNS[DEFAULT_PRONOUNS];

// A line about you, filled in: {farmer} your name; {they} {them} {their} {themself} (capitalised: {They} {Them}
// {Their}); {are} {have} {s} {es}, verbs that agree; {partner}, what you are to your spouse.
export function aboutFarmer(text, profile, name = profile?.name || 'the farmer') {
  const p = pronounsOf(profile);
  return text.replace(/\{farmer\}/g, name).replace(/\{(they|them|their|themself|They|Them|Their|are|have|s|es|partner)\}/g,
    (_, k) => (/^[A-Z]/.test(k) ? cap(p[k.toLowerCase()]) : p[k]));
}

// A profile's persona as a save can hold it: unknown values dropped, at most TRAIT_MAX traits. Changes it in place.
export function cleanPersona(profile) {
  if (!profile) return profile;
  if (!PRONOUNS[profile.pronouns]) profile.pronouns = DEFAULT_PRONOUNS;
  profile.traits = [...new Set(Array.isArray(profile.traits) ? profile.traits : [])].filter((t) => TRAITS[t]).slice(0, TRAIT_MAX);
  if (!BACKGROUNDS[profile.background]) profile.background = '';
  const likes = profile.likes && typeof profile.likes === 'object' ? profile.likes : {};
  profile.likes = Object.fromEntries(Object.keys(LIKES).map((k) => [k, LIKES[k].includes(likes[k]) ? likes[k] : '']));
  return profile;
}

// Picking a trait on the new game screen: toggles it, and a third pushes out the first picked.
export function toggleTrait(traits, t) {
  if (!TRAITS[t]) return traits;
  if (traits.includes(t)) return traits.filter((x) => x !== t);
  return [...traits, t].slice(-TRAIT_MAX);
}

// A background's gift in words ("6 turnip seeds"), or ''.
export function giftWords(key) {
  const g = BACKGROUNDS[key]?.gift;
  if (!g) return '';
  return [...Object.entries(g.seeds || {}).map(([k, n]) => `${n} ${CROPS[k].name.toLowerCase()} seeds`),
    ...Object.entries(g.bag || {}).map(([k, n]) => `${n} ${ITEMS[k].name.toLowerCase()}`), ...(g.gold ? [fmtGold(g.gold)] : [])].join(', ');
}

// The background's gift, given to save S once (a new farm). Returns what was given, in words, or ''.
export function giveBackground(S, key) {
  const g = BACKGROUNDS[key]?.gift;
  if (!g) return '';
  for (const [k, n] of Object.entries(g.seeds || {})) S.seeds[k] = (S.seeds[k] || 0) + n;
  for (const [k, n] of Object.entries(g.bag || {})) S.bag[k] = (S.bag[k] || 0) + n;
  if (g.gold) S.gold += g.gold;
  return giftWords(key);
}

// A plural for a flower crop ("primroses", "dahlias").
const flowers = (k) => { const n = CROPS[k]?.name.toLowerCase() || k; return /s$/.test(n) ? n : `${n}s`; };

// Something a neighbour says about you, or null: r a 0 to 1 roll (whether they say anything), r2 which thing.
export function remarkAbout(profile, r, r2) {
  if (!profile || r >= REMARK_CHANCE) return null;
  const pool = [...(profile.traits || []).map((t) => TRAITS[t]?.remark), BACKGROUNDS[profile.background]?.remark];
  const L = profile.likes || {};
  if (L.colour) pool.push(LIKE_REMARKS.colour.replace('{colour}', L.colour));
  if (L.flower) pool.push(LIKE_REMARKS.flower.replace('{flower}', flowers(L.flower)));
  if (L.hobby) pool.push(LIKE_REMARKS.hobby.replace('{hobby}', L.hobby));
  const lines = pool.filter(Boolean);
  return lines.length ? lines[Math.floor(r2 * lines.length) % lines.length] : null;
}

// The first day of your favourite season: a neighbour's line for it, or null. r: whether they say it, r2: which.
export function yourSeasonLine(profile, season, r, r2) {
  if (profile?.likes?.season !== season || r >= YOUR_SEASON.chance) return null;
  return YOUR_SEASON.lines[Math.floor(r2 * YOUR_SEASON.lines.length) % YOUR_SEASON.lines.length].replace('{season}', season.toLowerCase());
}

// Overheard: what neighbours say about you to each other, from your traits and background.
export const gossipAbout = (profile) => [...(profile?.traits || []).map((t) => TRAITS[t]?.gossip), BACKGROUNDS[profile?.background]?.gossip].filter(Boolean);

on('game:loaded', () => { cleanPersona(G.S?.profile); });
