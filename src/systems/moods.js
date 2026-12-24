// 134i: a mood for the day (data/moods.js). Pure: what a neighbour feels today comes from the date, the weather (today's
// and yesterday's) and the hour, so a reload shows the same day and tests need no game. systems/npcs.js uses it for
// their pace, their hello, their voice, a word about how they are and the emotes they make; and an ill neighbour stays
// home while Maren calls on them (houseCall).
import { MOODS, BASE, WEATHER_PULL, LIFE, LIFT, FIRST_SNOW, AFTER_FESTIVAL, BUSY, ILL, ILL_LINES, SAID_CHANCE } from '../data/moods.js';
import { bearing } from '../data/personality.js';   // 241: their own words for a mood, and which way they lean
import { festivalOn } from '../data/festivals.js';
import { HOMES } from '../data/homes.js';
import { dateParts } from '../core/time.js';
import { pick } from './topics.js';

const H = 60;
const oneOf = (list, r) => list[Math.floor(r * list.length)];
export const coldSnap = (day, weather, last) => dateParts(day).season === 'Winter' && weather === 'snow' && last === 'snow';
export const freshSnow = (weather, last) => weather === 'snow' && last !== 'snow';
export const afterFestival = (day) => day > 1 && !!festivalOn(dateParts(day - 1));

// Who is ill today, or null: a cold snap, not a festival day, and one of ILL.who (not `not`, your spouse).
export function illToday(day, weather, last, not = null) {
  if (!coldSnap(day, weather, last) || festivalOn(dateParts(day)) || pick(day, 7, 33) >= ILL.chance) return null;
  const who = ILL.who.filter((id) => id !== not);
  return oneOf(who, pick(day, 7, 34));
}

// def's mood now: { kind, line }. ctx: { day, weather, last (yesterday's weather), hour, ill (today's ill id or null) }.
// line: what they might say about it (null for fine); first: a cold snap's ill or busy day, said before anything else.
export function moodOf(def, { day, weather, last, hour, ill = null }) {
  const id = def.id;
  if (ill === id) return { kind: 'ill', line: oneOf(ILL_LINES, pick(day, def.seed, 35)), first: true };
  if (afterFestival(day) && hour < AFTER_FESTIVAL.until) return { kind: 'tired', line: bearing(id).tired || null };
  if (FIRST_SNOW.who.includes(id) && freshSnow(weather, last)) return { kind: 'wild', line: bearing(id).wild || null };
  if (id === BUSY.who && coldSnap(day, weather, last)) return { kind: 'tired', line: BUSY.line, first: true };
  const w = { ...BASE }, life = LIFE[id] || {}, who = bearing(id);
  for (const [k, v] of Object.entries(who.lean)) w[k] += v;
  for (const [k, v] of Object.entries(WEATHER_PULL[weather] || {})) w[k] = (w[k] || 0) + v;
  const up = life.up?.includes(weather), down = life.down?.includes(weather);
  if (up) w.bright += LIFT;
  if (down) w.low += LIFT;
  let r = pick(day, def.seed, 31) * Object.values(w).reduce((a, b) => a + b, 0), kind = 'fine';
  for (const [k, v] of Object.entries(w)) { if (r < v) { kind = k; break; } r -= v; }
  const own = (kind === 'bright' && up) || (kind === 'low' && down) ? life[kind] : null;
  return { kind, line: kind === 'fine' ? null : own || (who[kind] ? oneOf(who[kind], pick(day, def.seed, 36)) : null) };
}

// Whether def says something about their mood on the day's first talk (always when ill).
export const saysMood = (def, day, mood) => mood.kind === 'ill' || (!!mood.line && pick(day, def.seed, 37) < SAID_CHANCE);

export const paceFor = (mood) => MOODS[mood.kind]?.pace || 1;
export const voiceFor = (mood) => MOODS[mood.kind]?.voice || null;
export const helloFor = (mood) => MOODS[mood.kind]?.hello || 'wave';

// Maren's day with a house call on `ill` from ILL.call for an hour, standing at the foot of their door, facing it.
// Blocks that overlap the hour are cut round it.
export function houseCall(blocks, ill) {
  const home = HOMES[ill], from = ILL.call * H, to = from + H;
  if (!home?.door) return blocks;
  const out = [];
  for (const b of blocks) {
    if (b.to <= from || b.from >= to) { out.push(b); continue; }
    if (b.from < from) out.push({ ...b, to: from });
    if (b.to > to) out.push({ ...b, from: to });
  }
  out.push({ from, to, map: home.map, path: [[home.door[0], home.door[1] + 1]], stay: true, face: 'up', call: ill });
  return out.sort((a, b) => a.from - b.from);
}
