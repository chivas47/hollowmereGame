// 181b: the person sheet the game draws. The 16 x 20 one (data/personSheet.js), or, behind a flag while it is being
// drawn (roadmap 181b to 181f), the 16 x 32 one (data/personSheet2.js): open the game with ?people=big, or set
// localStorage 'hm.people' to 'big', and reload. Read once, when the game loads, so nothing switches mid-frame.
// Everything that draws people imports PERSON from here, never a sheet file, so 181f's switch is this one line.
import { PERSON as SMALL } from './personSheet.js';
import { PERSON2 } from './personSheet2.js';

export const bigPeople = (query, stored) => query === 'big' || stored === 'big';
function flag() {
  try { return bigPeople(new URLSearchParams(globalThis.location?.search || '').get('people'), globalThis.localStorage?.getItem('hm.people')); }
  catch { return false; }   // no page (node, the tests) or storage refused
}

// What the 16 x 32 sheet has not drawn yet is the adult's: a child or a body type drawn as an adult (same hands, no
// dy), and no idle poses (the plain frame is drawn). Styles stay the small sheet's, so a look keeps every choice
// while a style without bands yet is simply not drawn.
export function fill(big, small) {
  const bodies = {}, hands = {};
  for (const k of Object.keys(small.bodies)) {
    bodies[k] = big.bodies[k] || { ...big.bodies.adult };
    hands[k] = big.hands[k] || big.hands.adult;
  }
  return { ...big, styles: small.styles, bodies, hands };
}

export const BIG_PEOPLE = flag();
export const PERSON = BIG_PEOPLE ? fill(PERSON2, SMALL) : SMALL;
