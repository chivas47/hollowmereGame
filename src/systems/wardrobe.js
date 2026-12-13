// 134c: what a neighbour wears today (data/wardrobe.js): their own look, the season's clothes over it, then their day
// off, or a festival's best (work aprons and overalls off). Pure, from the day, so a reload dresses them the same.
// 134d: then the weather, when they are out under the sky: rain gear, a scarf in snow (data/wardrobe.js RAINWEAR).
import { WARDROBE, FESTIVAL_OFF, RAINWEAR, WIND_HATS, WEATHERWEAR } from '../data/wardrobe.js';
import { RAIN_WEATHERS } from '../data/schedules.js';
import { dateParts } from '../core/time.js';
import { festivalOn } from '../data/festivals.js';

// sky: { weather, outside, busy } (busy: their hands are on a doing's prop, so no umbrella). Without it, no weather.
export function dressFor(def, day, sky = null) {
  const w = WARDROBE[def.id] || {}, date = dateParts(day), wd = (day - 1) % 7;
  let look = { ...def.pal, ...(w[date.season] || {}) };
  if (w.rest?.days.includes(wd)) look = { ...look, ...w.rest.look };
  if (festivalOn(date)) look = w.festival ? { ...look, ...w.festival } : FESTIVAL_OFF.includes(look.outfit) ? { ...look, outfit: '' } : look;
  if (FESTIVAL_OFF.includes(look.jacket) && festivalOn(date) && !w.festival) look = { ...look, jacket: '' };   // 180e1
  return sky?.outside ? weatherLook(def, look, sky) : look;
}

const hood = (look, c) => ({ ...look, hat: c, band: shade(c), hatStyle: 'hood' });

function weatherLook(def, look, { weather, busy }) {
  if (RAIN_WEATHERS.includes(weather)) {
    const r = RAINWEAR[def.id] || {};
    if (r.umbrella) return busy ? hood(look, r.umbrella) : { ...look, umbrella: r.umbrella };
    if (r.raincoat) return hood({ ...look, ...(look.small ? {} : { outfit: 'coat', jacket: '', acc: r.raincoat }), shirt: r.raincoat, sleeves: '', scarf: null }, r.raincoat);   // 180e1: the coat in its own colour
    if (r.hood) return hood({ ...look, sleeves: '' }, r.hood);
    return look;
  }
  if (weather === 'snow' && !look.scarf) return { ...look, scarf: look.pants };
  return look;
}

// The rim of a hood: its own colour, a shade darker.
export function shade(hex, k = 0.72) {
  const n = parseInt(hex.slice(1), 16), ch = (s) => Math.round(((n >> s) & 255) * k).toString(16).padStart(2, '0');
  return `#${ch(16)}${ch(8)}${ch(0)}`;
}

// Breath shows out of doors on every Winter day.
export const breathes = (day, outside) => outside && dateParts(day).season === 'Winter';
// A hat the wind could take is held on past this much lean (systems/wind.js), unless the hands are busy.
export const holdsHat = (look, wind, busy = false) => !busy && !look.umbrella && !!look.hat && WIND_HATS.includes(look.hatStyle || 'straw') && Math.abs(wind) >= WEATHERWEAR.holdHat;
