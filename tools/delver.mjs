// 239: the player both simulators play (tools/delve.mjs down the mines, tools/venture.mjs through the Duskmarch): how
// long things take, how often a creature lands a hit, what they carry, and what a blow does, by the game's own rules
// for armour, debuffs and healing.
import { AFFLICTIONS } from '../src/data/debuffs.js';
import { ITEMS } from '../src/data/items.js';
import { WEAPONS } from '../src/data/weapons.js';
import { apply as applyStatus, value as statusValue, resolveHit } from '../src/systems/status/index.js';
import { MONSTERS } from '../src/data/monsters.js';
import { STATUSES } from '../src/data/statuses.js';
import { LAIRS, pace } from '../src/data/lairs.js';
import { blowType, hpCap } from '../src/systems/afflictions.js';

// ---- What is assumed about the player (game seconds; the clock runs 10 minutes a 5 real seconds: core/constants TICK) ----
export const MODEL = {
  walk: 0.36,          // s a tile: 62 px a second (systems/player.js), times 1.4 for the turns a real route takes
  sandSlow: 1 / 0.6,   // sinking sand's pace (data/surfaces.js sand)
  hit: 0.45,           // s a pick swing and the step between (data/animation.js pick: 0.34 s)
  swingDps: 3.33,      // sword damage a second per point of weapon damage, combos included (data/animation.js COMBO)
  aim: 0.75,           // share of swings that land
  exposure: 0.35,      // hits a creature lands per second of fighting it (at most 1: systems/health.js INVULNERABLE)
  passBy: 0.25,        // chance a creature you do not fight lands one hit as you pass it
  eatBelow: 0.35,      // eats when health or energy falls below this share
  foodEnergy: 1 / 0.45, // energy a dish gives per point of health (Stardew: health is 0.45 of a dish's energy)
  restBelow: 0.6,      // rests at a camp's fire below this share
  climb: 2,            // s to take a ladder
  stepOff: 0.6,        // chance a player sees the sand give (SINK.warn to react) and steps off before it opens
  smokeSlow: 1.25,     // v393: how much longer a way takes through the Smoke Crown's smoke (you see little, and feel your way)
  nearEdge: 0.3,       // v392: share of the Ash Slopes' standing time spent near enough a ledge for a gust to push you over
  ventWait: 1.2,       // v391: seconds a player waits at a line of vents for the gap between blasts (it crosses about half the floor's lines)
  dodge: 0.75,         // v387: chance a player busy mining or fighting sees a tremor's shadow (its warn) and steps out from under it
  puzzle: 90,          // s a floor type it does not play takes to solve (the Hollow's runes, races, songs, seams): then its way opens
};
// What each player carries (Stardew's gear by role at that point of the game).
export const GEAR = {
  start: { weapon: 'oldblade', pick: 1, def: 0, combat: 0, food: 2, foodHeal: 20, energy: 270 },     // the first days in the Hollow: the starting pickaxe and blade
  early: { weapon: 'cutlass', pick: 3, def: 2, combat: 6, food: 4, foodHeal: 60, energy: 270 },      // just through the Cavern's door
  mid:   { weapon: 'greatsword', pick: 4, def: 4, combat: 8, food: 6, foodHeal: 80, energy: 270 },
  late:  { weapon: 'duneblade', pick: 6, def: 5, combat: 10, food: 8, foodHeal: 100, energy: 270 },
};
// How each player plays: which ladder it takes, first choice first (types not listed: last); the share of a floor's
// creatures it ends up fighting; and how many ore rocks in reach it takes on a floor once the way down shows, the most
// valuable first (ore: 0, it leaves at once), only those whose ore sells for at least `worth`.
export const POLICIES = {
  fast: { prefer: ['shaft', 'sinkhole', 'quake', 'flood', 'bellows', 'gale', 'smoke', 'plain', 'quench', 'ambush', 'clear', 'miner', 'key', 'hoard'], fight: 0.35, ore: 0 },
  // v385: greed is ore and rich floors (a hoard first, then floors with loot or a chest), not fighting every creature for
  // one chest: a busy floor is a fighter's choice
  greedy: { prefer: ['hoard', 'tomb', 'plain', 'ambush', 'miner', 'key', 'clear', 'quake', 'flood', 'bellows', 'gale', 'smoke', 'quench', 'sinkhole', 'shaft'], fight: 0.5, ore: 10, worth: 25 },   // v385: ten rocks a floor (more cost more time than they are worth: tools/delve.mjs)
};

// What a bag is worth at sell prices: ore, gems, coal, and what chests give (bars, geodes).
export const oreValue = (bag) => Object.entries(bag).reduce((s, [k, n]) => s + (ITEMS[k]?.sell || 0) * (n || 0), 0);
export const pct = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

// 258: the share of a blow a creature born with a reflecting status sends back (the Prism Golem's sheen).
export const sentBack = (kind) => (MONSTERS[kind]?.statuses || []).flatMap((id) => STATUSES[id].behaviors || []).reduce((n, b) => n + (b.type === 'reflect' ? b.fraction : 0), 0);

// 263: the share of a farmer's damage that lands on a guardian, its room worked at a fair pace (data/lairs.js); 1 for others.
export const lairPace = (kind) => pace(kind);

// P: what they carry (GEAR); S: the farm; run: { food, afflicted }, changed as they eat and are hurt.
export function farmer(P, S, run) {
  const eat = () => {   // a dish gives health and energy (Stardew's food by role)
    while ((S.hp < S.maxHp * MODEL.eatBelow || S.energy < P.energy * MODEL.eatBelow) && run.food > 0) {
      S.hp = Math.min(hpCap(), S.hp + Math.round(P.foodHeal * statusValue('healReceived')));   // v397: haunted, rot, curses
      S.energy = Math.min(P.energy, S.energy + Math.round(P.foodHeal * MODEL.foodEnergy)); run.food--;
    }
  };
  const hurt = (n) => { S.hp -= n; eat(); };
  const dps0 = WEAPONS[P.weapon].damage * MODEL.swingDps * MODEL.aim;
  // v397 (roadmap 127): slower hands, misses and fright cut damage a second; a landed blow goes through the damage
  // pipeline (defense down, death mark) and may give the creature's debuff, as systems/afflictions.js does.
  const dpsNow = () => dps0 * statusValue('attackSpeed') * (1 - Math.min(0.95, statusValue('missChance'))) * statusValue('attackMult');
  const blow = (m) => {
    const raw = Math.max(1, Math.round(m.dmg) - P.def - (statusValue('defense', 'player', 0)));
    hurt(Math.max(1, Math.round(resolveHit({ amount: raw, type: blowType(m.kind || 'slime'), target: 'player' }).amount)));
    const a = AFFLICTIONS[m.kind || 'slime'];
    if (a && !a.charge && Math.random() < a.chance) { applyStatus('player', a.status, { source: m.kind }); run.afflicted++; }
  };
  // 263: a guardian's own attack over `secs` of fighting it: on its clock, at its share of the boss's blow, and as often
  // seen and stepped away from as any other shown danger. (What its room does to the fight's length is lairPace.)
  const signature = (m, secs) => {
    const M = LAIRS[m.kind]?.move;
    if (!M) return;
    for (let i = 0, n = Math.floor(secs / M.every + Math.random()); i < n && S.hp > 0; i++) if (Math.random() > MODEL.dodge) hurt(Math.max(1, Math.round(m.dmg * M.dmg) - P.def));
  };
  return { eat, hurt, dpsNow, blow, signature };
}
