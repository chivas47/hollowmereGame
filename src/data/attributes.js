// v396 (roadmap 126): every attribute a modifier may change, and its base: the value with nothing applied. Systems
// read attributes through systems/status/modifiers.js value(), never by summing buffs themselves.
// Kinds: 'level' (whole bonus points: skills, defense), 'mult' (a multiplier, base 1), 'chance' (a share, 0 to 1).
import { DAMAGE_TYPES, CATEGORIES } from './damage.js';

const own = (o) => Object.freeze(o);
export const ATTRIBUTES = Object.freeze({
  defense: own({ base: 0, kind: 'level', name: 'Defense' }),
  attackMult: own({ base: 1, kind: 'mult', name: 'Attack' }),
  moveSpeed: own({ base: 1, kind: 'mult', name: 'Speed' }),
  luck: own({ base: 0, kind: 'chance', name: 'Luck' }),
  maxEnergy: own({ base: 0, kind: 'level', name: 'Max energy' }),
  talk: own({ base: 0, kind: 'level', name: 'Friendship from talking' }),
  farming: own({ base: 0, kind: 'level', name: 'Farming' }),
  fishing: own({ base: 0, kind: 'level', name: 'Fishing' }),
  foraging: own({ base: 0, kind: 'level', name: 'Foraging' }),
  mining: own({ base: 0, kind: 'level', name: 'Mining' }),
  ranching: own({ base: 0, kind: 'level', name: 'Ranching' }),
  combat: own({ base: 0, kind: 'level', name: 'Combat' }),
  // resist_<type>: the share of that damage ignored (1 or more: immune; below 0: a weakness).
  ...Object.fromEntries(Object.keys(DAMAGE_TYPES).map((t) => [`resist_${t}`, own({ base: 0, kind: 'chance', name: `${DAMAGE_TYPES[t].name} resistance` })])),
  // statusResist_<category>: how much shorter harmful effects of that category last (1 or more: they cannot take hold).
  ...Object.fromEntries(CATEGORIES.map((c) => [`statusResist_${c}`, own({ base: 0, kind: 'chance', name: `${c} effect resistance` })])),
});
export const isAttribute = (a) => Object.prototype.hasOwnProperty.call(ATTRIBUTES, a);
