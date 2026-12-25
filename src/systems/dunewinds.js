// Roadmap 272: the wind over the Dunes, the wagon it lays bare, and the surveyor's pages (data/dunewinds.js).
// G.S.dunes: wagon (the day the last one was gone through), pages (how many are found, in order), truth (the middle
// sister's ground is dug). systems/dunes.js sets the wagon's tiles and the day's dig marks, and digs.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addPrompt, addLayer, addEntities, addWorldUpdater } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { TILE } from '../data/tiles.js';
import { ITEMS } from '../data/items.js';
import { WEEKDAYS } from '../data/seasons.js';
import { MAPS } from '../data/maps.js';
import { WIND, PAGES, PAGE_DIG, TRUTH, windy, windDay, wagonAt, wagonGoods } from '../data/dunewinds.js';
import { DUNES as D, within } from '../data/dunes.js';
import { mark } from './dunes.js';   // 277
import { motion } from '../core/motion.js';
import { addModifierSource } from './status/index.js';
import { giveFind } from './gear.js';
import { addItem } from './quality.js';
import { drawStorm } from '../render/dunes.js';

const S_ = () => G.S.dunes, OUT = D.map, blowing = () => !!G.S && windy(G.S.day);
let t = 0;

// ---- the pages ----
export const pagesFound = () => PAGES.slice(0, S_().pages);
export function findPage() {
  const s = S_();
  if (s.pages >= PAGES.length) return false;
  s.pages++; emit('sfx', 'chime');
  emit('ui:message', { title: `The surveyor's pages, ${s.pages} of ${PAGES.length}`, text: PAGES[s.pages - 1] });
  if (s.pages === PAGES.length) notify('That is all of them. Salma keeps the pages for you at the Oasis, if you want to read them again.');
  return true;
}
// Something was dug up or opened out here (dunes.js, sunstair.js). sure: a chest or the cache, which always holds one.
on('dunes:found', ({ sure }) => { if (sure || Math.random() < PAGE_DIG) findPage(); });
on('dunes:truth', () => { giveFind(TRUTH.prize, 'She was telling the truth. At her feet, in a box with forty years of accounts, you found'); });

// ---- the wagon ----
export function useWagon() {
  const s = S_(), day = G.S.day;
  if (s.wagon === day) { notify('Nothing left but the boards. The sand will have it back by morning.'); return; }
  s.wagon = day; emit('sfx', 'chime');
  const got = wagonGoods(day); for (const [k, n] of Object.entries(got)) addItem(k, n);
  notify(`A caravan's wagon, lost before the road was. Still under the seat: ${Object.entries(got).map(([k, n]) => `${n} ${ITEMS[k].name.toLowerCase()}`).join(', ')}.`);
  emit('dunes:found', { sure: true }); changed();
}
addInteraction(USE.landmark, ({ tile, mapId }) => { if (mapId !== OUT || tile !== TILE.wagon) return false; useWagon(); return true; });
addPrompt(USE.landmark, ({ tile, mapId }) => (mapId === OUT && tile === TILE.wagon && S_().wagon !== G.S.day ? 'Search the wagon' : null));

// What Salma says of the week's weather.
export function forecast() {
  const today = (G.S.day - 1) % 7, d = windDay(Math.floor((G.S.day - 1) / 7));
  if (d === today) return 'The wind is up today. No sun for your mirrors, and the dead walk in it. But it digs better than you do.';
  return d > today ? `The wind gets up on ${{ Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' }[WEEKDAYS[d]]}. That is when things come to light out there.` : 'The wind has blown itself out for this week.';
}

on('map:changed', (id) => { if (id === OUT && G.S?.dunes && blowing()) notify('The wind is up. The far side of the Dunes has gone, and something out there is creaking.'); });
addModifierSource((owner, attr, push) => {
  if (owner !== 'player' || attr !== 'moveSpeed' || mapNow() !== OUT || !blowing()) return;
  const S = me(); if (!within(D.settled, Math.floor(S.x / T), Math.floor(S.y / T))) push('mulPct', -WIND.slow);
});
addWorldUpdater((dt) => { if (mapNow() === OUT) t += dt; });
addEntities(() => { if (mapNow() !== OUT || !blowing()) return []; const [x, y] = wagonAt(G.S.day); return [mark('wagon', (S_().wagon === G.S.day ? 2 : 0) + (motion.shake && Math.sin(t * 5) > 0 ? 1 : 0), (x + 1) * T, (y + 1) * T - 2, 'wagon')]; });
addLayer(61, (c) => { if (mapNow() === OUT && blowing()) drawStorm(c, MAPS[OUT].grid[0].length, MAPS[OUT].grid.length, motion.shake ? t : 0); });
