// Difficulty (data/difficulty.js): the save's choice and the two multipliers combat reads at the moment of a hit.
import { G } from '../core/game.js';
import { emit, changed } from '../core/events.js';
import { DIFFICULTIES, DEFAULT_DIFFICULTY } from '../data/difficulty.js';

export const difficulty = () => DIFFICULTIES[G.S?.difficulty] ? G.S.difficulty : DEFAULT_DIFFICULTY;
const level = () => DIFFICULTIES[difficulty()];
// a creature's blow on a farmer, before armour
export const creatureDamage = (dmg) => dmg * level().dmg;
// a hit on a creature: more health is the same as each hit taking off less
export const creatureHit = (dmg) => dmg / level().hp;

export function setDifficulty(k) {
  if (!DIFFICULTIES[k] || !G.S) return;
  G.S.difficulty = k;
  emit('difficulty:changed', { difficulty: k });
  changed();
}
