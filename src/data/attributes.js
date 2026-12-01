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
  // v397 (roadmap 127): what the creatures' debuffs change (systems/afflictions.js lists who reads each).
  critChance: own({ base: 0, kind: 'chance', name: 'Critical chance' }),       // v399 (128c): on top of rings, the scout and the forge
  critPower: own({ base: 1, kind: 'mult', name: 'Critical damage' }),
  attackSpeed: own({ base: 1, kind: 'mult', name: 'Attack speed' }),
  blockChance: own({ base: 0, kind: 'chance', name: 'Block chance' }),        // v402 (128d): a shield turns a creature's blow aside
  xpMult: own({ base: 1, kind: 'mult', name: 'Skill XP' }),                   // v402: a tome; every skill's XP          // the weapon's cooldown is divided by it
  missChance: own({ base: 0, kind: 'chance', name: 'Miss chance' }),          // a swing misses a creature
  healReceived: own({ base: 1, kind: 'mult', name: 'Healing received' }),     // food and healing effects
  maxHpMult: own({ base: 1, kind: 'mult', name: 'Max health' }),              // health is held under max x this
  energyCost: own({ base: 1, kind: 'mult', name: 'Energy cost' }),            // every tool use
  vision: own({ base: 1, kind: 'mult', name: 'Vision' }),                     // the light round you underground
  damageTaken: own({ base: 1, kind: 'mult', name: 'Damage taken' }),          // every hit
  heavyDamageTaken: own({ base: 1, kind: 'mult', name: 'Damage from heavy blows' }),   // charges
  // resist_<type>: the share of that damage ignored (1 or more: immune; below 0: a weakness).
  ...Object.fromEntries(Object.keys(DAMAGE_TYPES).map((t) => [`resist_${t}`, own({ base: 0, kind: 'chance', name: `${DAMAGE_TYPES[t].name[0].toUpperCase()}${DAMAGE_TYPES[t].name.slice(1)} resistance` })])),
  // statusResist_<category>: how much shorter harmful effects of that category last (1 or more: they cannot take hold).
  ...Object.fromEntries(CATEGORIES.map((c) => [`statusResist_${c}`, own({ base: 0, kind: 'chance', name: `${c[0].toUpperCase()}${c.slice(1)} effect resistance` })])),
});
export const isAttribute = (a) => Object.prototype.hasOwnProperty.call(ATTRIBUTES, a);
