// v376 (roadmap 121a): what a Hollow floor asks of you (docs/sketches/121-floor-objectives.md). Each type: its name on
// the ladder that leads to it, the goal the HUD shows while you are on it, the floor it is first offered from, how
// often it is offered (weight), whether finishing it gives a chest (reward), and its own numbers.
// When the way down opens, EXITS ladders appear, each leading to a type drawn here (two different ones when it can);
// arriving by the lift or the entrance gives a plain floor, or a busy one as before (data/monsters.js BUSY).
export const FLOORS = {
  plain:  { name: 'a plain floor', goal: 'Find the ladder under one of the rocks.', from: 1, weight: 5, reward: false },
  clear:  { name: 'a busy floor', goal: 'Defeat every creature here: the ladder shows when the last falls.', from: 10, weight: 2, reward: true },
  key:    { name: 'a locked floor', goal: 'The way down is locked. The creature with the key glow carries it.', from: 5, weight: 2, reward: true },
  ambush: { name: 'a cursed chest', goal: 'The ladder is in sight. The cursed chest holds riches, if you survive opening it.', from: 8, weight: 2, reward: true,
    waves: 2, wave: (count) => Math.max(3, Math.round(count * 0.8)) },
};
export const EXITS = 2;
export const KEY = { hatch: 'ʓ', glow: '#ffd98a' };   // the locked hatch (solid until opened); the key's glow over its bearer
export const CURSED = 'ʔ';                            // the cursed chest (solid; Use to open it)

// The types a ladder can lead to from floor `next` (the floor below), heaviest first is not needed: weights decide.
export const offered = (next) => Object.entries(FLOORS).filter(([k, f]) => next >= f.from && !(k === 'clear' && next % 5 === 0)).map(([k]) => k);
// Draws `n` different types for the floor below (repeats only when fewer exist). roll: a random number source.
export function drawExits(next, roll, n = EXITS) {
  const pool = offered(next), out = [];
  while (out.length < n) {
    const left = pool.filter((k) => !out.includes(k)), from = left.length ? left : pool;
    const total = from.reduce((s, k) => s + FLOORS[k].weight, 0);
    let r = roll() * total, pick = from[from.length - 1];
    for (const k of from) { r -= FLOORS[k].weight; if (r < 0) { pick = k; break; } }
    out.push(pick);
  }
  return out;
}
