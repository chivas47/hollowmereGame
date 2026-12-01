// v401 (roadmap 128b): rarity, affixes and gear drops (systems/gearRolls.js). Nuno's answers (docs/sketches/128-gear.md):
// four rarities, 0 to 3 affixes; gear from creatures and chests, better deeper and from bosses.
// Item level: the depth's strength where it dropped (data/zones.js eff: Hollow floor n is n, the Cavern 100 + 2n,
// the Peak 100 + 3n, the Vent 130 + 3n). An affix's tier comes from the item level (TIER_FROM); its value is drawn
// within that tier's range. Numbers on Stardew's scale: its rings give +10% attack (ruby), +10% crit (aquamarine),
// +1 defense (topaz); 1.6's trinkets and innate weapon enchantments roll one or two such stats. So a ring's single
// affix is a ring's worth, and an epic piece with three is a little over two of Stardew's rings.
const freeze = (o) => Object.freeze(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Object.freeze({ ...v, kinds: Object.freeze(v.kinds), tiers: Object.freeze(v.tiers.map((t) => Object.freeze(t))) })])));

export const RARITY_AFFIXES = Object.freeze({ common: 0, uncommon: 1, rare: 2, epic: 3 });
export const TIER_FROM = Object.freeze([0, 40, 100]);   // item level for tiers 1, 2 and 3

// attr: data/attributes.js; op as the calculator's; kinds: the base kinds it may roll on (data/gear.js); tiers: [min, max].
export const AFFIXES = freeze({
  might:     { attr: 'attackMult', op: 'addPct', kinds: ['weapon', 'ring', 'gloves', 'amulet'], tiers: [[0.03, 0.05], [0.05, 0.08], [0.08, 0.12]] },
  keen:      { attr: 'critChance', op: 'flat', kinds: ['weapon', 'ring', 'gloves', 'amulet'], tiers: [[0.02, 0.03], [0.03, 0.05], [0.05, 0.08]] },
  cruel:     { attr: 'critPower', op: 'addPct', kinds: ['weapon', 'gloves', 'amulet'], tiers: [[0.10, 0.15], [0.15, 0.25], [0.25, 0.40]] },
  swift:     { attr: 'attackSpeed', op: 'addPct', kinds: ['weapon', 'gloves'], tiers: [[0.03, 0.05], [0.05, 0.07], [0.07, 0.10]] },
  stout:     { attr: 'defense', op: 'flat', kinds: ['ring', 'boots', 'helmet', 'chest', 'offhand'], tiers: [[1, 1], [1, 2], [2, 3]] },
  fleet:     { attr: 'moveSpeed', op: 'addPct', kinds: ['boots', 'amulet', 'trinket'], tiers: [[0.02, 0.03], [0.03, 0.05], [0.05, 0.07]] },
  lucky:     { attr: 'luck', op: 'flat', kinds: ['ring', 'amulet', 'trinket'], tiers: [[0.01, 0.01], [0.01, 0.02], [0.02, 0.03]] },
  hardy:     { attr: 'maxEnergy', op: 'flat', kinds: ['ring', 'amulet', 'chest'], tiers: [[10, 15], [15, 20], [20, 30]] },
  thrifty:   { attr: 'energyCost', op: 'addPct', kinds: ['ring', 'gloves', 'trinket'], tiers: [[-0.03, -0.05], [-0.05, -0.07], [-0.07, -0.10]] },   // less energy: weakest first, as every range
  mending:   { attr: 'healReceived', op: 'addPct', kinds: ['amulet', 'chest', 'trinket'], tiers: [[0.05, 0.08], [0.08, 0.12], [0.12, 0.18]] },
  emberward: { attr: 'resist_fire', op: 'flat', kinds: ['ring', 'boots', 'helmet', 'chest', 'amulet'], tiers: [[0.08, 0.12], [0.12, 0.18], [0.18, 0.25]] },
  frostward: { attr: 'resist_frost', op: 'flat', kinds: ['ring', 'boots', 'helmet', 'chest', 'amulet'], tiers: [[0.08, 0.12], [0.12, 0.18], [0.18, 0.25]] },
  venomward: { attr: 'resist_poison', op: 'flat', kinds: ['ring', 'boots', 'helmet', 'chest', 'amulet'], tiers: [[0.08, 0.12], [0.12, 0.18], [0.18, 0.25]] },
  stormward: { attr: 'resist_shock', op: 'flat', kinds: ['ring', 'boots', 'helmet', 'chest', 'amulet'], tiers: [[0.08, 0.12], [0.12, 0.18], [0.18, 0.25]] },
  steady:    { attr: 'statusResist_physical', op: 'flat', kinds: ['boots', 'helmet', 'chest'], tiers: [[0.10, 0.15], [0.15, 0.20], [0.20, 0.30]] },
  calm:      { attr: 'statusResist_psychological', op: 'flat', kinds: ['helmet', 'amulet', 'trinket'], tiers: [[0.10, 0.15], [0.15, 0.20], [0.20, 0.30]] },
  farmer:    { attr: 'farming', op: 'flat', kinds: ['ring', 'amulet', 'trinket'], tiers: [[1, 1], [1, 1], [1, 2]] },
  angler:    { attr: 'fishing', op: 'flat', kinds: ['ring', 'amulet', 'trinket'], tiers: [[1, 1], [1, 1], [1, 2]] },
  forager:   { attr: 'foraging', op: 'flat', kinds: ['ring', 'amulet', 'trinket'], tiers: [[1, 1], [1, 1], [1, 2]] },
  miner:     { attr: 'mining', op: 'flat', kinds: ['ring', 'amulet', 'trinket'], tiers: [[1, 1], [1, 1], [1, 2]] },
});

// How likely each rarity is, by item level: weights that lean rarer the deeper (Diablo's shape, our sizes). An
// elite draws twice; a boss never drops less than rare.
export const rarityWeights = (level) => ({ common: 64, uncommon: 24 + level * 0.06, rare: 9 + level * 0.06, epic: 1 + level * 0.025 });

// Drops (Stardew: a mine creature rarely drops a ring or boots; floor chests hold weapons, boots and rings):
// creature: the share of defeats that drop a piece (an elite's three times); chest: of reward and treasure chests.
export const GEAR_DROPS = Object.freeze({ creature: 0.015, elite: 3, chest: 0.3, boss: 1 });
// What a piece salvages into (cinder shards: the forge's and, in 128e, the reforge's currency).
export const SALVAGE = Object.freeze({ common: 1, uncommon: 2, rare: 4, epic: 8 });
// Bases that never drop at random: the old blade, a boss's own blade, the crafted band, the cleats on their peg.
export const NO_DROP = Object.freeze(['oldblade', 'gravewarden', 'umbriteband', 'icecleats']);
