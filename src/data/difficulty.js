// Difficulty (chosen on the new game screen, changed any time from the menu's Farms page). It scales combat only:
// how hard creatures hit the farmers and how much health they have. Normal is the game as balanced; Stardew has no
// counterpart, so Easy and Hard sit either side of the challenge brazier's x1.25 (data/monsters.js ELITE.tougher).
// Applied at the moment of the hit (systems/difficulty.js), so a change takes effect at once, on creatures already out.
export const DIFFICULTIES = {
  easy:   { name: 'Easy',   dmg: 0.5, hp: 0.75, desc: 'Creatures hit half as hard and have three quarters of their health.' },
  normal: { name: 'Normal', dmg: 1,   hp: 1,    desc: 'Creatures as the game is balanced.' },
  hard:   { name: 'Hard',   dmg: 1.5, hp: 1.5,  desc: 'Creatures hit half again as hard and have half again as much health.' },
};
export const DEFAULT_DIFFICULTY = 'normal';
