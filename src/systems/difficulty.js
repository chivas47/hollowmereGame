// Difficulty (data/difficulty.js): the save's choice and the two multipliers combat reads at the moment of a hit.
// Nuno's decision: a change counts from the next mine floor or area, not mid-fight (no dropping to Easy for a boss).
// G.S.difficulty is the choice (saved); the level in force is taken from it on load, a new floor and a map change.
import { G, me } from '../core/game.js';
import { on, emit, changed } from '../core/events.js';
import { DIFFICULTIES, DEFAULT_DIFFICULTY } from '../data/difficulty.js';

const valid = (k) => (DIFFICULTIES[k] ? k : DEFAULT_DIFFICULTY);
let active = DEFAULT_DIFFICULTY;
// the choice, as saved
export const difficulty = () => valid(G.S?.difficulty);
// the level in force where the player is now
export const activeDifficulty = () => active;
export const pending = () => difficulty() !== active;
function apply() {
  if (active === difficulty()) return;
  active = difficulty();
  emit('difficulty:changed', { difficulty: active, applied: true });
}
for (const ev of ['game:loaded', 'mine:floor', 'map:changed']) on(ev, apply);

const level = () => DIFFICULTIES[active];
// a creature's blow on a farmer, before armour
export const creatureDamage = (dmg) => dmg * level().dmg;
// a hit on a creature: more health is the same as each hit taking off less
export const creatureHit = (dmg) => dmg / level().hp;

export function setDifficulty(k) {
  if (!DIFFICULTIES[k] || !me()) return;
  G.S.difficulty = k;
  emit('difficulty:changed', { difficulty: k, applied: false });
  changed();
}
