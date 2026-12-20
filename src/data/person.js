// 181b: the person sheet the game draws. The 16 x 20 one (data/personSheet.js), or, behind a flag while it is being
// drawn (roadmap 181b to 181f), the 16 x 32 one (data/personSheet2.js): open the game with ?people=big, or set
// localStorage 'hm.people' to 'big', and reload. Read once, when the game loads, so nothing switches mid-frame.
// 182a: the 32 x 40 chibi sheet (data/personSheet3.js, roadmap 182a to 182f, which replaces 181f) the same way, with
// ?people=chibi or 'hm.people' set to 'chibi'.
// 183f: the switch. The 24 x 32 sheet (person3) is the one the game draws; until the old art is retired the 16 x 20
// one is still behind ?people=small and the 16 x 32 one behind ?people=big, for comparing.
// Everything that draws people imports PERSON from here, never a sheet file, so the switch is this one line.
import { PERSON as SMALL } from './personSheet.js';
import { PERSON2 } from './personSheet2.js';
import { PERSON3 } from './personSheet3.js';

// 182a: which sheet a flag asks for: 'big' (16 x 32), 'small' (16 x 20, 183f) or '' (person3, 24 x 32; 'chibi', its
// old flag, is the same). The address wins over storage.
const SETS = ['big', 'small'];
export function peopleSet(query, stored) {
  return SETS.includes(query) ? query : SETS.includes(stored) ? stored : '';
}
export const bigPeople = (query, stored) => peopleSet(query, stored) === 'big';
function flag() {
  try { return peopleSet(new URLSearchParams(globalThis.location?.search || '').get('people'), globalThis.localStorage?.getItem('hm.people')); }
  catch { return ''; }   // no page (node, the tests) or storage refused
}

// A body the 16 x 32 sheet has not drawn is drawn as its adult (same hands, no dy); since 181b2 it has the child, the
// body types and the idle poses. Styles stay the small sheet's, so a look keeps every choice while a style without
// bands yet is simply not drawn.
export function fill(big, small) {
  const bodies = {}, hands = {};
  for (const k of Object.keys(small.bodies)) {
    bodies[k] = big.bodies[k] || { ...big.bodies.adult };
    hands[k] = big.hands[k] || big.hands.adult;
  }
  return { ...big, styles: small.styles, bodies, hands };
}

export const PEOPLE_SET = flag();
export const BIG_PEOPLE = PEOPLE_SET === 'big';
export const PERSON = PEOPLE_SET === 'big' ? fill(PERSON2, SMALL) : PEOPLE_SET === 'small' ? SMALL : fill(PERSON3, SMALL);   // 183f
