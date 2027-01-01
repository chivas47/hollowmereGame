// The night transition. Other systems hook in through events and write into the report.
import { G, me } from '../core/game.js';
import { START, END } from '../core/constants.js';
import { SANITY } from '../data/sanity.js';

const STAY_BASES = ['-', 'house'];   // outdoors and indoors; caves, the mine and runs reset with the day
import { emit, changed, holdChanges } from '../core/events.js';
import { dateParts } from '../core/time.js';
import { save } from '../core/state.js';
import { MAPS } from '../data/maps.js';
import { placePlayer, mover, blocked, nearestOpen, BOX } from './world.js';
import { settle } from '../core/landing.js';

// 311: what the morning brings (the quarry's rocks) may land where a farmer who stayed up is standing: they step to the
// nearest open ground.
function stepAside(p) {
  const at = MAPS[p.map] && nearestOpen(p.x, p.y, BOX, p.map, 4);
  if (at) Object.assign(p, at);
}

// Whether a farmer still up at dawn stays where they are on a map, or a new day resets it.
export const staysUp = (map) => STAY_BASES.includes(MAPS[map]?.base || '-') && map !== 'mine';

// Roadmap 138a: awake: still up at 6 am, the day turns over around you: no energy back (only sleep restores it),
// and you stay where you are, unless you are somewhere a new day resets (then you are home, as before).
// late: in bed after 2 am (systems/sanity.js gives back less).
export function sleep(passedOut, { awake = false } = {}) {
  settle(mover());   // v425: a swing under way lands in the day it was swung (core/landing.js)
  const S = me(), before = dateParts(S.day).season;
  const report = { passedOut, awake, late: S.time >= END, grown: 0, payout: 0, withered: 0, newSeason: null };
  const stay = awake && staysUp(S.map);
  const keep = { map: S.map, x: S.x, y: S.y, dir: S.dir, energy: S.energy, hp: S.hp };

  // 369: a dozen systems say something changed in one night; the HUD and the journal hear it once, before the save.
  holdChanges(() => { turn(S, before, report, { awake, passedOut, keep }); changed(); });

  if (!stay) {
    const bed = !passedOut && !awake && MAPS[keep.map]?.bed, id = bed ? keep.map : 'house', sp = bed || MAPS.house.spawn;   // you wake by the bed you lay down in (274: a map's `bed`, the island's hammock)
    placePlayer(id, sp.x, sp.y, sp.dir);
    save({ night: true });
    emit('map:changed', id);
  } else save({ night: true });
  changed();
  emit('day:report', report);
}
// The night itself: the day that ends, the date, the day that begins.
function turn(S, before, report, { awake, passedOut, keep }) {
  emit('day:closing', report);   // 142: the day as played, before the night changes anything (systems/recap.js)
  emit('day:end', report);
  S.day++; S.time = START;
  S.energy = awake ? keep.energy : passedOut ? Math.round(S.maxEnergy * SANITY.collapse.energy) : S.maxEnergy;
  G.clockAcc = 0; G.swing = null;

  const after = dateParts(S.day).season;
  if (after !== before) { report.newSeason = after; emit('season:changed', { from: before, to: after, report }); }
  const clear = [G.S, G.P2].filter((p) => p && MAPS[p.map] && !blocked(p.x, p.y, BOX, p.map));
  emit('day:start', report);
  for (const p of clear) stepAside(p);
  if (awake) { S.energy = keep.energy; S.hp = Math.min(keep.hp, S.maxHp); }   // day:start listeners top these up after a sleep
}
