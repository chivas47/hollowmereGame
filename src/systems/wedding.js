// 461: the days a family looks forward to, and what is worn on the first of them. Pure: it reads the save it is given.
// weddingDay: when a yes given today is kept (data/romance.js WEDDING_DAYS on, or the first day after that when the square
// is not a festival's). lookingForward: the wedding (or a roommate's move) and a baby's birth still to come, for the Journal
// (systems/journal.js) and the quest board's calendar (ui/village.js), so neither is only said once. wedWear: the
// farmer's own clothes changed for the day (data/romance.js WEDDING_WEAR has the candidates').
import { WEDDING_DAYS, WEDDING_WEAR } from '../data/romance.js';
import { festivalOn } from '../data/festivals.js';
import { NPCS } from '../data/npcs.js';
import { DRESSES } from '../data/people.js';
import { dateParts } from '../core/time.js';

const nameOf = (id) => NPCS.find((d) => d.id === id)?.name || id;
export function freeDay(day) { while (festivalOn(dateParts(day))) day++; return day; }
export const weddingDay = (today) => freeDay(today + WEDDING_DAYS);
export const dateOf = (day) => { const d = dateParts(day); return `${d.season} ${d.d}`; };
export const inDays = (n) => (n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);

export function lookingForward(S) {
  const out = [], w = S.wedding, b = S.baby, when = (day) => `${dateOf(day)}, ${inDays(day - S.day)}`;
  if (w) {
    const who = nameOf(w.id);
    out.push(w.roommate ? { id: 'wedding', day: w.day, map: 'farm', name: `${who} moves in`, text: `${who} moves in ${inDays(w.day - S.day)}`, how: `${who} comes to live at the farmhouse on ${when(w.day)}.` }
      : { id: 'wedding', day: w.day, map: 'village', name: `Your wedding with ${who}`, text: `Your wedding with ${who} is ${inDays(w.day - S.day)}`, how: `On ${when(w.day)}, in the square, first thing in the morning. There is nothing to bring: the valley sees to it.` });
  }
  if (b) out.push({ id: 'baby', day: b.due, map: 'farm', name: 'A baby on the way', text: `The baby is due ${inDays(b.due - S.day)}`, how: `On ${when(b.due)}. The crib in the nursery is ready.` });
  return out;
}

// A farmer in a dress marries in a dress, anyone else in a waistcoat; their face, hair and skin are their own.
export const wedWear = (pal) => WEDDING_WEAR[DRESSES.includes(pal.outfit) || pal.outfit === 'skirt' ? 'gown' : 'suit'];
