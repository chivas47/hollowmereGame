// 134c: what a neighbour wears today (data/wardrobe.js): their own look, the season's clothes over it, then their day
// off, or a festival's best (work aprons and overalls off). Pure, from the day, so a reload dresses them the same.
import { WARDROBE, FESTIVAL_OFF } from '../data/wardrobe.js';
import { dateParts } from '../core/time.js';
import { festivalOn } from '../data/festivals.js';

export function dressFor(def, day) {
  const w = WARDROBE[def.id] || {}, date = dateParts(day), wd = (day - 1) % 7;
  let look = { ...def.pal, ...(w[date.season] || {}) };
  if (w.rest?.days.includes(wd)) look = { ...look, ...w.rest.look };
  if (festivalOn(date)) look = w.festival ? { ...look, ...w.festival } : FESTIVAL_OFF.includes(look.outfit) ? { ...look, outfit: '' } : look;
  return look;
}
