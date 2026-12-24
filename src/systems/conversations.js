// 134h: conversations, not lines (data/conversations.js). Which question a neighbour asks today, the answer they bring
// up days later, what they notice about you, and the small saved record of your answers (G.S.talks). systems/npcs.js
// startTalk asks these on the day's first talk; answering is npcs.js answerQuestion (it moves the hearts).
// Pure where it can be: everything about you comes in a `you` context, so tests need no game.
import { NOTED, bearing } from '../data/personality.js';
import { QUESTIONS, QUESTION, LATER, NOTICE, NOTICES } from '../data/conversations.js';
import { RAIN_WEATHERS } from '../data/schedules.js';
import { underSky } from '../data/weather.js';
import { slotKind, heldItem } from '../data/hotbar.js';
import { ITEMS } from '../data/items.js';
import { CLOTHES } from '../data/clothing.js';
import { pick } from './topics.js';
import { dateParts } from '../core/time.js';

// The question's wording for this neighbour.
export const askOf = (q, id) => (typeof q.ask === 'string' ? q.ask : q.ask[id] || q.ask.any);
// 244: what they say back to your answer: for the questions anyone may ask, in their own manner (data/personality.js).
export const replyOf = (r, id) => (typeof r.reply === 'string' ? r.reply : r.reply[bearing(id).manner]);
// The questions this neighbour can ask.
export const asksFor = (id) => Object.keys(QUESTIONS).filter((k) => !QUESTIONS[k].who || QUESTIONS[k].who.includes(id));

// Today's question from def, or null. mem: G.S.talks.asked (id -> { question: { a, day, told } }).
export function questionFor(def, mem, day) {
  const mine = mem[def.id] || {}, last = Math.max(-Infinity, ...Object.values(mine).map((r) => r.day));
  if (day - last < QUESTION.gap || pick(day, def.seed, 21) >= QUESTION.chance) return null;
  const open = asksFor(def.id).filter((k) => !mine[k]);
  return open.length ? open[Math.floor(pick(day, def.seed, 22) * open.length)] : null;
}

// Conditions a remembered answer waits for (a reply's later.when). you: see youNow().
export const WHEN = {
  rain: (y) => RAIN_WEATHERS.includes(y.weather),
  early: (y) => y.early,
  tired: (y) => y.tired,
  late: (y) => y.late,
  rod: (y) => y.holding === 'rod',
  pick: (y) => y.holding === 'pick',
};
export const holds = (when, you) => !when || (when.startsWith('season:') ? you.season === when.slice(7) : !!WHEN[when]?.(you));

// An answer def remembers and brings up today: { q, line }, or null. Once each, LATER.from to LATER.to days after.
export function laterFor(def, mem, day, you) {
  for (const [q, r] of Object.entries(mem[def.id] || {})) {
    const age = day - r.day, later = QUESTIONS[q]?.replies[r.a]?.later;
    if (!r.told && later && age >= LATER.from && age <= LATER.to && holds(later.when, you)) return { q, line: later.line };
  }
  return null;
}

// What def notices about you today: { kind, line }, or null. The most striking thing first.
export function noticeFor(def, day, you) {
  if (pick(day, def.seed, 23) >= NOTICE.chance) return null;
  const kind = you.soaked ? 'soaked' : you.tired ? 'tired' : you.early ? 'early' : you.late ? 'late' : you.dressed ? 'dressed'
    : you.holding && NOTICES[you.holding] ? you.holding : null;
  if (!kind) return null;
  const pool = NOTED[bearing(def.id).manner]?.[kind] || NOTICES[kind], line = pool[Math.floor(pick(day, def.seed, 24) * pool.length)];
  return { kind, line: line.replace('{item}', kind === 'dressed' ? you.dressed : you.item || '') };
}

const named = (k) => { const n = ITEMS[k]?.name.toLowerCase(); return n ? `${/^[aeiou]/.test(n) ? 'an' : 'a'} ${n}` : null; };

// The new piece of clothing neighbour id has not remarked on yet, or null. Keeps G.S.talks.wore up to date: the
// last outfit seen, the piece last put on and when, and who has said something about it.
export function newPiece(S, id) {
  const w = S.talks.wore, now = S.outfit || {};
  if (!w.outfit) { w.outfit = { ...now }; return null; }   // a save from before 134h: nothing counts as new
  const put = Object.keys(now).find((k) => now[k] && now[k] !== w.outfit[k]);
  if (put) Object.assign(w, { piece: now[put], since: S.day, seen: [] });
  if (Object.keys({ ...now, ...w.outfit }).some((k) => now[k] !== w.outfit[k])) w.outfit = { ...now };
  const on = w.piece && Object.values(now).includes(w.piece);
  return on && S.day - w.since <= NOTICE.fresh && !w.seen.includes(id) ? CLOTHES[w.piece]?.name.toLowerCase() || null : null;
}

// You, as a neighbour meeting you now sees you.
export function youNow(S, id) {
  const holding = slotKind(S), item = holding === 'item' ? heldItem(S) : null;
  return {
    weather: S.weather, season: dateParts(S.day).season,
    soaked: RAIN_WEATHERS.includes(S.weather) && underSky(S.map),
    tired: S.energy < NOTICE.tired * S.maxEnergy,
    early: S.time < NOTICE.early, late: S.time >= NOTICE.late,
    holding: holding === 'item' ? (item ? 'item' : null) : holding, item: named(item),
    dressed: newPiece(S, id),
  };
}

// Records your answer (a: the reply's index).
export function remember(S, id, q, a) {
  S.talks.asked[id] = { ...(S.talks.asked[id] || {}), [q]: { a, day: S.day, told: false } };
}

// A saved record made sound (core/state.js merge): known neighbours, questions and replies only.
export function cleanTalks(saved, ids) {
  const asked = {}, src = saved?.asked && typeof saved.asked === 'object' ? saved.asked : {};
  for (const id of ids) {
    const mine = {};
    for (const [q, r] of Object.entries(src[id] || {})) {
      if (QUESTIONS[q] && r && Number.isInteger(r.a) && QUESTIONS[q].replies[r.a]) mine[q] = { a: r.a, day: +r.day || 0, told: !!r.told };
    }
    if (Object.keys(mine).length) asked[id] = mine;
  }
  const w = saved?.wore || {};
  return { asked, wore: { outfit: w.outfit && typeof w.outfit === 'object' ? { ...w.outfit } : null, piece: CLOTHES[w.piece] ? w.piece : null, since: +w.since || 0, seen: Array.isArray(w.seen) ? w.seen.filter((x) => typeof x === 'string') : [] } };
}
