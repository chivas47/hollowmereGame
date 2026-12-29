// Things you craft and place on the farm. Crafting costs materials and gold (Bram supplies the fittings).
// kind: 'tree' a fruit tree sapling (data/trees.js), 'sprinkler' waters soil every morning, 'machine' turns an item into an artisan good, 'decor' just looks nice.
import { PRESERVABLE, CROPS } from './crops.js';   // v335: PRESERVABLE, the crops without the flowers
import { FORAGE } from './forage.js';
import { JAR_PREFIX } from './artisan.js';
import { TREES, FRUIT } from './trees.js';
import { FURNITURE } from './furniture.js';
import { FISH } from './fish.js';
import { MINERALS } from './minerals.js';
import { RECYCLE, BAIT, TACKLE } from './angling.js';
import { STATUES } from './valley.js';   // 143
import { MARK_DECOR } from './orders.js';   // 145

export const PLACEABLES = {
  sprinkler:  { name: 'Copper sprinkler', short: 'Sprinkler', kind: 'sprinkler', reach: 1, square: false },
  sprinkler2: { name: 'Iron sprinkler',   short: 'Iron spr.', kind: 'sprinkler', reach: 1, square: true },
  sprinkler3: { name: 'Steel sprinkler',  short: 'Steel spr.', kind: 'sprinkler', reach: 2, square: true },
  crock:      { name: 'Brine crock',      short: 'Crock',     kind: 'machine' },
  churn:      { name: 'Butter churn',     short: 'Churn',     kind: 'machine' },
  vat:        { name: 'Cheese vat',       short: 'Vat',       kind: 'machine' },
  lantern:    { name: 'Frost lantern',    short: 'Lantern',   kind: 'decor', blurb: 'It glows softly once the sun goes down.', glow: true },
  // 137c: Bram's gift at your first Lantern Float (data/traditions.js FLOAT.keepsake); not sold or crafted.
  paperlantern: { name: 'Paper lantern',  short: 'Lantern',   kind: 'decor', blurb: 'A paper lantern on one of Bram\'s frames, like the ones the village sets on the sea. It glows after dark.', glow: true },
  // v218: left on the farm by overnight surprises (systems/surprises.js); not crafted, kept and moved like decor.
  stoneowl:   { name: 'Stone owl',        short: 'Owl',       kind: 'decor', blurb: 'An owl carved from grey stone, left by the house one night. Nobody knows who made it.' },
  oddfigure:  { name: 'Odd stone figure', short: 'Figure',    kind: 'decor', blurb: 'A small, smooth figure of a stone you cannot place. It is warm to the touch, even in winter.' },
  // 145: keepsakes from special orders (data/orders.js mark); not sold or crafted.
  ...Object.fromEntries(Object.entries(MARK_DECOR).map(([k, d]) => [k, { name: d.name, short: d.short, kind: 'decor', blurb: d.blurb }])),
  // 143: Aurel's statues of the guardians you have beaten (data/valley.js); not sold or crafted.
  ...Object.fromEntries(Object.entries(STATUES).map(([k, d]) => [k, { name: d.name, short: d.short, kind: 'decor', blurb: d.blurb, boss: d.boss }])),
  // Fertilizers go on tilled soil (kind 'fertilizer'). quality: booster level, speed: share of growth
  // time saved, retain: chance the soil stays watered overnight. Boosters and tonics go on before planting.
  booster:    { name: 'Soil booster',        short: 'Booster',   kind: 'fertilizer', quality: 1 },
  booster2:   { name: 'Rich soil booster',   short: 'Rich bst.', kind: 'fertilizer', quality: 2 },
  booster3:   { name: 'Heirloom booster',    short: 'Heirloom',  kind: 'fertilizer', quality: 3 },
  tonic:      { name: 'Growth tonic',        short: 'Tonic',     kind: 'fertilizer', speed: 0.1 },
  tonic2:     { name: 'Strong growth tonic', short: 'Strong tn.', kind: 'fertilizer', speed: 0.25 },
  mulch:      { name: 'Mulch',               short: 'Mulch',     kind: 'fertilizer', retain: 0.33 },
  mulch2:     { name: 'Thick mulch',         short: 'Th. mulch', kind: 'fertilizer', retain: 0.66 },
  ...Object.fromEntries(Object.entries(TREES).map(([k, t]) => [k, { name: t.name, short: t.short, kind: 'tree' }])),
  // v19: fences block the way and join up with their neighbours; a gate opens when you face it;
  // paths are walkable floors. An alder cone plants a wild tree (systems/clearing.js).
  fence:      { name: 'Wood fence',     short: 'Fence',     kind: 'fence', color: '#a5753f' },
  stonefence: { name: 'Stone fence',    short: 'St. fence', kind: 'fence', color: '#9aa3ab' },
  hardfence:  { name: 'Hardwood fence', short: 'Hd. fence', kind: 'fence', color: '#6e4626' },
  gate:       { name: 'Gate',           short: 'Gate',      kind: 'gate',  color: '#a5753f' },
  woodpath:   { name: 'Wood path',      short: 'W. path',   kind: 'floor', color: '#b08a5a' },
  stonepath:  { name: 'Stone path',     short: 'S. path',   kind: 'floor', color: '#a9a49a' },
  alderseed:  { name: 'Alder cone',     short: 'Cone',      kind: 'sprout' },
  // v20: catches a storm's lightning as a storm cell (systems/weather.js).
  lightningrod: { name: 'Lightning rod', short: 'L. rod',  kind: 'machine' },
  // v26: smelting.
  furnace:    { name: 'Furnace',          short: 'Furnace',   kind: 'machine', fire: true },
  kiln:       { name: 'Charcoal kiln',    short: 'Kiln',      kind: 'machine', fire: true },
  // v27: artisan machines, part 2 (Stardew roles in the comments of RECIPES).
  brewbarrel: { name: 'Brew barrel',      short: 'Barrel',    kind: 'machine' },
  eggpress:   { name: 'Egg press',        short: 'Egg press', kind: 'machine' },
  loom:       { name: 'Loom',             short: 'Loom',      kind: 'machine' },
  oilpress:   { name: 'Oil press',        short: 'Oil press', kind: 'machine' },
  beebox:     { name: 'Bee box',          short: 'Bee box',   kind: 'machine' },
  gemcopier:  { name: 'Gem copier',       short: 'Copier',    kind: 'machine' },
  dryer:      { name: 'Drying rack',      short: 'Dryer',     kind: 'machine' },
  mushroomlog:{ name: 'Mushroom log',     short: 'Mush. log', kind: 'machine' },
  smoker:     { name: 'Fish smoker',      short: 'Smoker',    kind: 'machine', fire: true },
  treetap:    { name: 'Tree tap',         short: 'Tap',       kind: 'tap' },
  // v28: livestock. The incubator hatches eggs into animals; a silo turns cut grass into hay; grass starter plants a tuft.
  incubator:  { name: 'Incubator',        short: 'Incubator', kind: 'machine' },
  silo:       { name: 'Silo',             short: 'Silo',      kind: 'decor' },
  // v30: a small shipping bin to put anywhere on the farm or in the shed (kind 'bin': facing it ships, systems/buildings.js).
  minibin:    { name: 'Mini shipping bin', short: 'Mini bin', kind: 'bin' },
  // v31: presses 100 gel into a slime egg; the incubator hatches it for the slime pen.
  slimepress: { name: 'Slime press',      short: 'Sl. press', kind: 'machine' },
  recycler:   { name: 'Recycler',         short: 'Recycler',  kind: 'machine' },   // v41
  seedmaker:  { name: 'Seed maker',       short: 'Seed mkr',  kind: 'machine' },   // v216
  gardenpot:  { name: 'Garden pot',       short: 'Pot',       kind: 'planter' },   // v217 (systems/gardenpots.js)
  crabpot:    { name: 'Crab pot',         short: 'Crab pot',  kind: 'pot' },       // v42: placed on pond water (systems/pots.js)
  // v32: used from the kit anywhere, it takes you home (systems/helpers.js) and is used up.
  homecharm:  { name: 'Home charm',       short: 'Charm',     kind: 'charm' },
  grassstarter: { name: 'Grass starter',  short: 'Grass',     kind: 'grass' },
  // v37: bombs, used from the kit in the Hollow (systems/treasure.js; radius and damage in data/guild.js BOMBS).
  emberbomb:  { name: 'Ember bomb',       short: 'Ember bmb', kind: 'bomb' },
  blastbomb:  { name: 'Blast bomb',       short: 'Bomb',      kind: 'bomb' },
  greatbomb:  { name: 'Great bomb',       short: 'Great bmb', kind: 'bomb' },
  // v71: management tools (systems/storage.js). A chest holds items out of the bag; a sign shows what you write on it;
  // the farm computer reports on the farm.
  chest:      { name: 'Chest',            short: 'Chest',     kind: 'chest' },
  bigchest:   { name: 'Big chest',        short: 'Big chest', kind: 'chest' },
  sign:       { name: 'Wood sign',        short: 'Sign',      kind: 'sign' },
  farmcomputer: { name: 'Farm computer',  short: 'Computer',  kind: 'computer' },
  // v24: furniture, placed inside the farmhouse (bought from the catalogue there).
  ...Object.fromEntries(Object.entries(FURNITURE).map(([k, f]) => [k, { name: f.name, short: f.name.length > 10 ? f.name.split(' ').pop() : f.name, kind: 'furniture', walk: !!f.walk, wall: !!f.wall }])),
};

// key -> what it makes (a PLACEABLES key). makes: how many one craft gives (default 1). Lanterns are only sold at the Frostlight Market.
export const RECIPES = {
  // v26: ore became bars at Stardew's 5 ore to a bar (Stardew's sprinklers: a copper and an iron bar, and up).
  sprinkler:  { cost: 75,  needs: { copperbar: 1, stone: 5 }, desc: 'Waters the 4 tiles next to it every morning.' },
  sprinkler2: { cost: 200, needs: { ironbar: 1, copperbar: 1 }, desc: 'Waters all 8 tiles around it every morning.' },
  sprinkler3: { cost: 900, needs: { ironbar: 1, gel: 5 },   desc: 'Waters the 24 tiles in a 5 by 5 square around it every morning.' },
  crock:      { cost: 500, needs: { stone: 30, copperbar: 1 }, desc: 'Jars a crop, fruit or forage item over 3 nights. Worth twice the item plus 50g. Roe becomes aged roe, worth twice the roe.' },
  churn:      { cost: 400, needs: { copperbar: 1 },         desc: 'Turns milk into butter overnight.' },
  vat:        { cost: 600, needs: { ironbar: 1 },           desc: 'Turns goat milk into soft cheese overnight.' },
  booster3:   { cost: 0,   needs: { ironbar: 1, gel: 10 },  desc: 'Highest soil booster: crops can come out heirloom quality.' },
  // Stardew: wood fence 2 wood, stone fence 2 stone, hardwood fence 1 hardwood, gate 10 wood, paths 1 each.
  fence:      { cost: 0, needs: { wood: 10 },    makes: 5, desc: 'Five fence posts. They join up and block the way.' },
  stonefence: { cost: 0, needs: { stone: 10 },   makes: 5, desc: 'Five stone fence posts.' },
  hardfence:  { cost: 0, needs: { hardwood: 5 }, makes: 5, desc: 'Five hardwood fence posts.' },
  gate:       { cost: 0, needs: { wood: 10 },    desc: 'Opens and closes when you face it. Fits in a fence line.' },
  woodpath:   { cost: 0, needs: { wood: 5 },     makes: 5, desc: 'Five tiles of wooden path. Weeds and stones never grow on paths.' },
  stonepath:  { cost: 0, needs: { stone: 5 },    makes: 5, desc: 'Five tiles of stone path. Weeds and stones never grow on paths.' },
  // Stardew: 1 iron bar, 1 refined quartz, 5 bat wings. Ours: stone for the quartz; v251 (85b): leatherwing for the wings (a copper bar before).
  lightningrod: { cost: 0, needs: { ironbar: 1, leatherwing: 5, stone: 10 }, desc: 'Catches a lightning strike in a storm and keeps it as a storm cell (500g).' },
  // Stardew: furnace 20 copper ore + 25 stone; charcoal kiln 20 wood + 2 copper bars.
  furnace:    { cost: 0, needs: { copper: 20, stone: 25 }, desc: 'Smelts 5 ore and 1 coal into a bar while you wait.' },
  kiln:       { cost: 0, needs: { wood: 20, copperbar: 2 }, desc: 'Burns 10 wood into 1 coal while you wait.' },
  // v27. Stardew: keg 30 wood, 1 copper bar, 1 iron bar, oak resin; mayonnaise machine 15 wood, 15 stone, copper bar, earth crystal;
  // loom 60 wood, 30 fiber, pine tar; oil maker 50 slime, 20 hardwood, gold bar; bee house 40 wood, 8 coal, iron bar, maple syrup;
  // tapper 40 wood, 2 copper bars; crystalarium 99 stone, gold and iridium bars, battery; dehydrator 30 wood, clay, fire quartz;
  // mushroom log 10 hardwood, 10 moss; fish smoker 10 hardwood, sea jellies. What we lack becomes wood, stone, bars, gel or a storm cell.
  brewbarrel: { cost: 0, needs: { wood: 30, copperbar: 1, ironbar: 1 }, desc: 'Fruit becomes wine (3 times the fruit) in 7 nights; a vegetable becomes juice (2.25 times) in 4.' },
  eggpress:   { cost: 0, needs: { wood: 15, stone: 15, copperbar: 1 }, desc: 'Turns an egg into egg spread (190g) overnight.' },
  loom:       { cost: 0, needs: { wood: 60, fiber: 30 }, desc: 'Weaves 5 fiber into a cloth overnight.' },
  oilpress:   { cost: 0, needs: { gel: 20, wood: 20, ironbar: 1 }, desc: 'Presses sweet corn into corn oil (100g) overnight.' },
  beebox:     { cost: 0, needs: { wood: 40, coal: 8, ironbar: 1 }, desc: 'Bees make meadow honey (100g) every 4 nights, outside winter. A ripe flower within 5 tiles makes it that flower\'s honey, worth more.' },
  treetap:    { cost: 0, needs: { wood: 40, copperbar: 2 }, desc: 'Fix it to a grown alder: alder syrup (180g) every 8 nights. Chopping the tree gives the tap back.' },
  gemcopier:  { cost: 0, needs: { stone: 50, ironbar: 3, stormcell: 1 }, desc: 'Copies a gem again and again: quartz every night, violet stone every 2.' },
  dryer:      { cost: 0, needs: { wood: 30, copperbar: 1, stone: 20 }, desc: 'Dries 5 fruit or 5 Hollow caps overnight (worth 7.5 times one, plus 25).' },
  mushroomlog:{ cost: 0, needs: { wood: 15, fiber: 10 }, desc: 'Grows Hollow caps every 4 nights, outside winter.' },
  smoker:     { cost: 0, needs: { wood: 20, ironbar: 1 }, desc: 'Smokes a fish with 1 coal while you wait: worth twice the fish.' },
  // v28. Stardew: ostrich incubator 50 bone fragments, 50 hardwood, 20 cinder shards (the big coop's own is built in);
  // silo 100g, 100 stone, 10 clay, 5 copper bars. Stone stands in for the clay and bones, wood for the hardwood.
  incubator:  { cost: 0, needs: { wood: 50, stone: 50, ironbar: 2 }, desc: 'Hatches an egg into an animal: chicken and duck eggs in 9 nights, Mossback eggs in 12, Strider eggs in 15, slime eggs in 3. It needs room in the coop or barn.' },
  // v30. Stardew's mini shipping bin is a quest reward with no recipe; ours costs about an early machine.
  minibin:    { cost: 0, needs: { wood: 30, copperbar: 1 }, desc: 'Ships your basket from anywhere you put it, like the big bin.' },
  // v31. Stardew's slime egg-press: 25 coal, a fire quartz, a battery pack (ours: a violet stone, a storm cell).
  slimepress: { cost: 0, needs: { coal: 25, violet: 1, stormcell: 1 }, desc: 'Presses 100 slime gel into a slime egg overnight. Hatch it in the incubator for the slime pen.' },
  // v32. Stardew's farm warp totem: 1 hardwood, 1 honey, 20 fiber.
  // v33. Stardew's fiber seeds: 1 mixed seeds, 5 sap, 1 clay (wood for the sap, stone for the clay). seed: makes seeds, not a kit object.
  fiberseed:  { cost: 0, needs: { wood: 5, stone: 1 }, seeds: { mixed: 1 }, seed: true, desc: 'One packet of fiber seeds: grows anywhere outdoors in any season, without water, into 4 to 7 fiber in 7 days.' },
  homecharm:  { cost: 0, needs: { hardwood: 1, honey: 1, fiber: 20 }, desc: 'Use it from the kit anywhere to go straight home. Used up.' },
  // v37. Stardew's cherry bomb (4 copper ore, 1 coal, mining 1), bomb (4 iron ore, 1 coal, mining 6) and mega bomb
  // (4 gold ore, solar and void essence, mining 8; v251 (85b): sunmote and gloommote, an iron bar and gel before). skill: [skill, level] to learn it.
  emberbomb:  { cost: 0, needs: { copper: 4, coal: 1 }, skill: ['mining', 1], desc: 'Throw it from the kit in the Hollow: after a moment it breaks every rock within 2 tiles and hurts monsters (and you) nearby.' },
  blastbomb:  { cost: 0, needs: { iron: 4, coal: 1 }, skill: ['mining', 6], desc: 'A bigger bomb: breaks rocks within 3 tiles.' },
  greatbomb:  { cost: 0, needs: { gold: 4, sunmote: 1, gloommote: 1 }, skill: ['mining', 8], desc: 'The biggest bomb: breaks rocks within 4 tiles.' },
  // v41: fishing. item: makes bag items, not kit objects. Stardew: bait 1 bug meat (5); wild bait 10 fiber, 5 slime,
  // 5 bug meat (5); spinner 2 iron bars; cork bobber 10 wood, 5 hardwood, 10 slime; trap bobber 1 copper bar, 10 sap;
  // treasure hunter 2 gold bars; lead bobber (Willy's). Gel stands in for sap; v251 (85b): chitin is the bug meat (gel before).
  bait:      { cost: 0, needs: { chitin: 1 }, makes: 5, item: true, desc: 'Five bait. With the ashwood rod or better, fish bite in half the time.' },
  wildbait:  { cost: 0, needs: { fiber: 10, gel: 5, chitin: 5 }, makes: 5, item: true, desc: 'Five wild bait: sooner bites, and a quarter of catches come in pairs.' },
  spinner:   { cost: 0, needs: { ironbar: 2 }, item: true, desc: 'Tackle for the ironwood rod: fish bite a quarter sooner. Lasts 20 catches.' },
  corkbob:   { cost: 0, needs: { wood: 10, hardwood: 5, gel: 10 }, item: true, desc: 'Tackle: a quarter bigger catch bar. Lasts 20 catches.' },
  trapbob:   { cost: 0, needs: { copperbar: 1, gel: 10 }, item: true, desc: 'Tackle: the meter drains a third slower. Lasts 20 catches.' },
  leadbob:   { cost: 0, needs: { ironbar: 1, stone: 10 }, item: true, desc: 'Tackle: your bar stops bouncing at the bottom. Lasts 20 catches.' },
  treasurer: { cost: 0, needs: { goldbar: 2 }, item: true, desc: 'Tackle: more treasure, and its meter never drains. Lasts 20 catches.' },
  // v251 (85b). Stardew's bone mill grinds 5 bone fragments into 5 to 10 basic fertilizer; ours is a recipe at its low end.
  // name: shown instead of the product's; out: the kit object it makes (a soil booster), not one of its own.
  bonemeal:  { cost: 0, needs: { boneshard: 5 }, makes: 5, out: 'booster', name: 'Bone meal', desc: 'Grind 5 bone shards into 5 soil boosters.' },
  // v251 (85b). Stardew's iridium band (5 iridium bars, 50 solar and 50 void essence, combat 9): a ring that is
  // the ember ring and the glow ring in one (Stardew's: glow, magnet and ruby rings).
  umbriteband: { cost: 0, needs: { umbritebar: 5, sunmote: 50, gloommote: 50 }, item: true, skill: ['combat', 9], desc: 'A ring that works as an ember ring and a glow ring at once: weapons hit 10% harder and the Hollow is brighter.' },
  // v42. Stardew's crab pot: 40 wood, 3 iron bars.
  crabpot:   { cost: 0, needs: { wood: 40, ironbar: 3 }, desc: 'Set it on the Wilds pond and bait it: each morning a crayfish, a snail, a winkle or some trash.' },
  // Stardew's recycling machine: 25 wood, 25 stone, 1 iron bar.
  recycler:  { cost: 0, needs: { wood: 25, stone: 25, ironbar: 1 }, desc: 'Turns trash from the pond into wood, coal, fiber, quartz, stone or ore overnight.' },
  // v217. Stardew's garden pot: 1 clay, 10 hardwood, 1 stone; we have no clay or hardwood to spare, so 10 stone and
  // 10 wood. Known from the start (Nuno, November 2026; Stardew teaches it when the greenhouse is repaired).
  gardenpot: { cost: 0, needs: { stone: 10, wood: 10 }, desc: 'Holds one crop, indoors or out. Indoors it grows in any season; water it like soil.' },
  // v216. Stardew's seed maker: 25 wood, 10 coal, 1 gold bar, learnt at Farming 9.
  seedmaker: { cost: 0, needs: { wood: 25, coal: 10, goldbar: 1 }, skill: ['farming', 9], desc: 'Turns a crop the seed stall sells into 1 to 3 of its seeds while you wait, sometimes with a few mixed seeds.' },
  // v71. Stardew: chest 50 wood; big chest 120 wood, 2 copper bars; wood sign 25 wood; farm computer 10 dwarf gadgets,
  // a battery pack, 10 refined quartz (ours: 2 iron bars for the gadgets, a storm cell for the battery, quartz for the quartz).
  chest:      { cost: 0, needs: { wood: 50 }, desc: 'Holds 36 kinds of item out of your bag, safe from gifts, orders, machines and the bin. Place it on the farm, in the shed or in the house.' },
  bigchest:   { cost: 0, needs: { wood: 120, copperbar: 2 }, desc: 'Holds 70 kinds of item.' },
  sign:       { cost: 0, needs: { wood: 25 }, desc: 'Write a few words on it to label a field or a row of machines.' },
  farmcomputer: { cost: 0, needs: { ironbar: 2, stormcell: 1, quartz: 10 }, desc: 'Reports on the farm: crops ready and unwatered, machines ready, animals not yet petted, hay in the loft.' },
  silo:       { cost: 100, needs: { stone: 110, copperbar: 5 }, desc: 'With a silo on the farm, cutting grass gives hay for the barn loft half the time.' },
};

// v28: which egg makes which spread, and what hatches from which egg (Stardew: 9 nights, dinosaur 12 here, ostrich 15).
export const EGG_SPREAD = { egg: 'mayo', duckegg: 'duckmayo', mossegg: 'mossmayo' };
export const HATCH = { egg: 'chicken', duckegg: 'duck', mossegg: 'mossback', bigegg: 'strider', slimeegg: 'slime' };
const HATCH_NIGHTS = { egg: 9, duckegg: 9, mossegg: 12, bigegg: 15, slimeegg: 3 };   // v31: Stardew's slime incubator takes about 3 days

// v37: nights the gem copier takes per gem (Stardew's crystalarium: about a day for cheap gems, 5 for a diamond).
const COPY_NIGHTS = { violet: 2, ambergem: 2, emberquartz: 2, tidestone: 3, heartstone: 3, starstone: 5 };

// Machines: accepts(itemKey) -> bool, product(itemKey) -> item key, nights to finish.
export const MACHINES = {
  crock: { accepts: (k) => k in PRESERVABLE || k in FRUIT || (k in FORAGE && !FORAGE[k].whole) || k.startsWith('roe_'), product: (k) => (k.startsWith('roe_') ? `aged_${k.slice(4)}` : JAR_PREFIX + k), nights: 3, hint: 'a crop, fruit, forage item or roe' },
  churn: { accepts: (k) => k === 'cowmilk', product: () => 'butter', nights: 1, hint: 'milk' },
  vat:   { accepts: (k) => k === 'goatmilk', product: () => 'cheese', nights: 1, hint: 'goat milk' },
  // Nothing goes in: a storm's lightning fills it (systems/weather.js).
  lightningrod: { accepts: () => false, product: () => 'stormcell', nights: 0, hint: 'lightning, during a storm' },
  // takes: what one load uses up (default: one of the item). nights 0: ready at once.
  furnace: { accepts: (k) => ['copper', 'iron', 'gold', 'umbrite'].includes(k), takes: (k) => ({ [k]: 5, coal: 1 }), product: (k) => `${k}bar`, nights: 0, hint: '5 ore and 1 coal' },
  kiln:    { accepts: (k) => k === 'wood', takes: () => ({ wood: 10 }), product: () => 'coal', nights: 0, hint: '10 wood' },
  // v27. nights may depend on the item; auto: makes an item every so many nights with nothing put in; repeat: starts again after collecting.
  brewbarrel: { accepts: (k) => k in FRUIT || k in PRESERVABLE, product: (k) => (k in FRUIT ? `wine_${k}` : `juice_${k}`), nights: (k) => (k in FRUIT ? 7 : 4), hint: 'a fruit or a vegetable' },
  eggpress:   { accepts: (k) => k in EGG_SPREAD, product: (k) => EGG_SPREAD[k], nights: 1, hint: 'an egg' },
  loom:       { accepts: (k) => k === 'fiber' || k === 'wool', takes: (k) => ({ [k]: k === 'wool' ? 1 : 5 }), product: () => 'cloth', nights: 1, hint: '5 fiber or a wool' },
  oilpress:   { accepts: (k) => k === 'corn' || k === 'truffle', product: (k) => (k === 'truffle' ? 'truffleoil' : 'oil'), nights: 1, hint: 'sweet corn or a truffle' },
  // v338: flower: within that many tiles (straight-line, as Stardew's 5) the nearest ripe flower makes its own honey.
  beebox:     { accepts: () => false, auto: { item: 'honey', every: 4, winter: false, flower: 5 }, product: () => 'honey', nights: 0, hint: 'nothing: the bees do the work' },
  gemcopier:  { accepts: (k) => !!MINERALS[k]?.gem, product: (k) => k, nights: (k) => COPY_NIGHTS[k] || 1, repeat: true, hint: 'a gem' },
  recycler:   { accepts: (k) => k in RECYCLE, product: (k) => { let r = Math.random(); for (const [it, c] of RECYCLE[k]) { if (r < c) return it; r -= c; } return RECYCLE[k][0][0]; }, nights: 1, hint: 'trash from the pond' },   // v41
  dryer:      { accepts: (k) => k in FRUIT || k === 'mushroom', takes: (k) => ({ [k]: 5 }), product: (k) => `dried_${k}`, nights: 1, hint: '5 fruit or 5 Hollow caps' },
  mushroomlog:{ accepts: () => false, auto: { item: 'mushroom', every: 4, winter: false }, product: () => 'mushroom', nights: 0, hint: 'nothing: give it time' },
  smoker:     { accepts: (k) => k in FISH, takes: (k) => ({ [k]: 1, coal: 1 }), product: (k) => `smoked_${k}`, nights: 0, hint: 'a fish and 1 coal' },
  // v28. hatch: egg -> animal kind. Collecting moves the animal into the coop or barn (systems/livestock.js).
  slimepress: { accepts: (k) => k === 'gel', takes: () => ({ gel: 100 }), product: () => 'slimeegg', nights: 1, hint: '100 slime gel' },
  incubator:  { accepts: (k) => k in HATCH, hatch: HATCH, product: (k) => k, nights: (k) => HATCH_NIGHTS[k], hint: 'an egg' },
  // v216: seeds go to the seed pouch, not the bag (systems/artisan.js); product is "seed:<crop>".
  seedmaker:  { accepts: (k) => seedStock(k), product: (k) => `seed:${k}`, seeds: true, nights: 0, hint: 'a crop the seed stall sells' },
};

// v216, the seed maker (Stardew's: 1 to 3 seeds of the crop put in, and now and then mixed seeds as well; the mixed
// seeds' chance is ours, Stardew's ancient seeds have no counterpart). Only crops the seed stall stocks: not the
// Oasis's ruby stalk, crafted fiber seeds or seed packets (Nuno, November 2026).
export const SEED_MAKER = { min: 1, max: 3, mixedChance: 0.1, mixedMin: 1, mixedMax: 5 };
export const seedStock = (k) => !!CROPS[k] && !CROPS[k].packet && !CROPS[k].crafted && !CROPS[k].shop;
// What one crop makes, from two rolls in [0, 1): { seeds, mixed }.
export function seedYield(r1, r2, r3 = r2) {
  const M = SEED_MAKER;
  return { seeds: M.min + Math.floor(r1 * (M.max - M.min + 1)), mixed: r2 < M.mixedChance ? M.mixedMin + Math.floor(r3 * (M.mixedMax - M.mixedMin + 1)) : 0 };
}

// Tiles a sprinkler at (x, y) waters.
export function sprinklerTiles(def, x, y) {
  const out = [];
  for (let dy = -def.reach; dy <= def.reach; dy++) for (let dx = -def.reach; dx <= def.reach; dx++) {
    if (!dx && !dy) continue;
    if (!def.square && dx && dy) continue;
    out.push([x + dx, y + dy]);
  }
  return out;
}

// Sold at the seed stall all year (Stardew scale: grass starter 100g, basic 100g, quality 150g; saplings at their tree's price).
export const SUPPLIES = { grassstarter: 100, booster: 100, booster2: 150, tonic: 100, tonic2: 150, mulch: 100, mulch2: 150,
  ...Object.fromEntries(Object.entries(TREES).map(([k, t]) => [k, t.cost])) };

// v217, garden pots (systems/gardenpots.js): where a pot's crop ignores the season (indoors, the greenhouse, the
// island); anywhere else it keeps to its crop's seasons and withers when the season turns, like field crops.
export const POT_INDOORS = new Set(['house', 'shed', 'attic', 'greenhouse', 'island']);

// 361: the Crafting menu's kinds, in order. A recipe falls in by what it makes (a kit object's own kind, or bait, tackle and
// seeds by the recipe's flags), so a new recipe finds its place by itself; anything not named here goes under Other.
export const RECIPE_KINDS = {
  field: { name: 'Field', of: ['sprinkler', 'fertilizer', 'planter', 'seed'] },
  machine: { name: 'Machines', of: ['machine', 'tap', 'bin', 'computer'] },
  build: { name: 'Fences and paths', of: ['fence', 'gate', 'floor'] },
  storage: { name: 'Storage and signs', of: ['chest', 'sign'] },
  fishing: { name: 'Fishing', of: ['bait', 'tackle', 'pot'] },
  other: { name: 'Other', of: [] },
};
export function recipeKind(k) {
  const rc = RECIPES[k], made = rc.seed ? 'seed' : rc.item ? (BAIT[k] ? 'bait' : TACKLE[k] ? 'tackle' : 'item') : PLACEABLES[rc.out || k].kind;
  return Object.keys(RECIPE_KINDS).find((id) => RECIPE_KINDS[id].of.includes(made)) || 'other';
}
