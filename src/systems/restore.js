// Roadmap 138d: farm life restores sanity (data/sanity.js RESTORE, docs/sketches/138-sanity.md). The Lamplighter's
// broth (the one dish that counts), the day's first hello to a good friend, patting the pet, and a festival. Each goes
// through mind(), so while sleepless none lifts sanity past 50. The Lamplighter teaches the broth when his night scene
// ends; saves that saw it before get it in merge() (core/state.js).
import { G, me } from '../core/game.js';
import { on } from '../core/events.js';
import { addWorldUpdater } from '../core/registry.js';
import { RESTORE, SANITY } from '../data/sanity.js';
import { mind } from './sanity.js';
import { learn } from './cooking.js';
import { festivalOpen } from './festivals.js';
import { asFarmer } from './partner.js';
import { mover } from './world.js';

const R = RESTORE;
const festDay = { you: null, p2: null };   // the day a festival last restored each farmer (not saved: at most a second top-up after a reload, same day)

on('sanity:shown', () => learn(R.broth.dish, 'The Lamplighter\'s words stay with you.'));

on('food:eaten', ({ key }) => { if (key === R.broth.dish) mind(R.broth.mind, 'broth'); });
on('npc:greeted', ({ hearts }) => { if (hearts >= R.friend.hearts) mind(R.friend.mind, 'friend'); });
on('pet:patted', () => mind(R.pet, 'pet'));

// At a festival while it is open: all of it, once a day. Checked on arriving and every frame (cheap: it stops early).
export function festivalCheck(who = 'you') {
  const S = me();
  if (!S?.sanity || festDay[who] === S.day || !R.festival.maps.includes(S.map) || !festivalOpen()) return false;
  festDay[who] = S.day;
  mind(SANITY.max, 'festival');
  return true;
}
// 138e: farmer two at a festival, where they stand (their own sanity: systems/partner.js OWN_STATS).
const theirFestival = () => (G.P2 ? asFarmer('p2', () => festivalCheck('p2')) : false);
on('map:changed', () => festivalCheck(mover()));   // 448: whoever arrives, for themselves alone
addWorldUpdater(() => { festivalCheck(); theirFestival(); });   // a festival can open while you are already there
