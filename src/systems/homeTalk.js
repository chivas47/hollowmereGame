// Roadmap 137a: neighbours who have been inside your farmhouse talk about it (data/homeTalk.js). Your spouse or
// roommate on the day's first talk (systems/npcs.js), the dinner's first guest (systems/birthday.js). Pure: it reads the
// save it is given and changes nothing, so it needs no saved field of its own.
import { HOME, SPOUSE_HOME, NEW_PIECE, DINNER_HOME } from '../data/homeTalk.js';
import { FURNITURE } from '../data/furniture.js';
import { PARTNER_SAYS, FAMILY_SAYS, DATE_LINES, SPOUSE_LINES, FAMILY_LINES, APART } from '../data/partnerTalk.js';
import { stageAt } from '../data/family.js';
import { pick } from './topics.js';
import { unsaid } from './said.js';

// Pieces of furniture standing in the farmhouse (G.S.placed keys 'house:x,y'; the shed and attic do not count).
export const piecesIn = (S) => Object.entries(S.placed || {}).filter(([k, p]) => k.startsWith('house:') && FURNITURE[p?.kind]).length;
export const homeScore = (S) => piecesIn(S) + HOME.reno * (S.house?.renos?.length || 0) + (S.house?.wall || S.house?.floor ? HOME.decor : 0);
export const homeTier = (S) => HOME.tiers.find((t) => homeScore(S) >= t.min).id;

// What a spouse or roommate says about the house, or null for their usual words. news: yesterday's record
// (systems/news.js yesterday()) or null. A piece placed yesterday is always mentioned; otherwise the house about
// one day in HOME.every, the same all day, unless it is fresh in your mind (lately).
export function spouseHomeLine(def, S, day, news, lately = () => false) {
  const lines = SPOUSE_HOME[def.id];
  if (!lines) return null;
  const piece = FURNITURE[news?.placed?.at(-1)];
  if (piece) return NEW_PIECE[def.seed % NEW_PIECE.length].replace('{piece}', piece.name.toLowerCase());
  const l = lines[homeTier(S)];
  return pick(day, def.seed, 40) < 1 / HOME.every && !lately(l) ? l : null;   // 460: not one you have just heard
}

// 460: what somebody you are seeing, or live with, says as just that (data/partnerTalk.js), or null for what they say as the friend
// they still are: one talk in two, never one you have just heard (lately: systems/said.js). A spouse talks about the baby on
// the way, or a child by name, in some of them. nth: the day's talk, 0 the first. Pure, like the rest here.
export function partnerLine(def, S, day, nth, lately) {
  const st = S.npcs[def.id], lines = st.married ? SPOUSE_LINES[def.id] : st.dating ? DATE_LINES[def.id] : null, at = (salt) => pick(day, def.seed, salt + nth * 7);
  if (!lines || at(50) >= PARTNER_SAYS) return null;
  return (st.married && at(51) < FAMILY_SAYS && unsaid(familyLines(def, S, day), lately, at(52))) || unsaid(lines, lately, at(53));
}
export function familyLines(def, S, day) {
  const f = S.roommate ? null : FAMILY_LINES[def.id], kids = S.children || [];
  if (!f) return [];
  if (S.baby) return f.expecting;
  const c = kids[Math.floor(pick(day, def.seed, 54) * kids.length)];
  return c ? f[stageAt(day - c.born) === 'baby' ? 'baby' : 'child'].map((l) => l.replace(/\{child\}/g, c.name)) : [];
}
// Whether a friend's line still suits them now that you share a house.
export const suits = (st) => (st.married ? (l) => !APART.has(l) : () => true);

// A dinner guest looking round the house.
export function dinnerHomeLine(def, S) {
  const lines = DINNER_HOME[homeTier(S)];
  return lines[def.seed % lines.length];
}
