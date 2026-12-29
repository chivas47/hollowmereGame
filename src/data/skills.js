// Skills level from 0 to 10. XP is cumulative; LEVEL_XP[n] is the XP needed for level n + 1.
// Every level adds BONUS_PER_LEVEL chance (20% at level 10, like a gathering perk) of an extra item when you gather with that skill.
// Levels 5 and 10 each add ENERGY_PER_MILESTONE max energy.
export const SKILLS = {
  farming:  { name: 'Farming',  verb: 'harvest' },
  foraging: { name: 'Foraging', verb: 'forage' },
  fishing:  { name: 'Fishing',  verb: 'catch' },
  mining:   { name: 'Mining',   verb: 'break a rock' },
  ranching: { name: 'Ranching', verb: 'collect eggs or milk' },
  combat:   { name: 'Combat',   verb: 'defeat a slime' },   // v34
};
// 362: Stardew's curve (100, 380, 770, 1300, 2150, 3300, 4800, 6900, 10000, 15000) at 0.6, as our actions give about 0.6 of
// Stardew's XP (forage 5 for its 7, stone 1, a catch 7 to 22). Before, it was a fifth, and level 10 came within a month.
// The steps in core/migrations.js keep their own copy of a curve they moved saves from or to.
export const LEVEL_XP = [60, 230, 460, 780, 1300, 2000, 2900, 4150, 6000, 9000];
export const BONUS_PER_LEVEL = 0.02;
export const MILESTONES = [5, 10];
export const ENERGY_PER_MILESTONE = 5;

export const levelFor = (xp) => LEVEL_XP.filter((n) => xp >= n).length;
