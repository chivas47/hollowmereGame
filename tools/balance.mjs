#!/usr/bin/env node
// Balance simulator. Plays the real game systems headlessly with a simple bot and reports
// where gold comes from, where it goes, and when each purchase becomes affordable.
//
// Usage (from the repo root, Node 22+):
//   node tools/balance.mjs                       112 days (one year), strategy "full", 5 runs
//   node tools/balance.mjs --days 224 --runs 10  two years, more runs
//   node tools/balance.mjs --strategy crops      farming, forage and fishing only
//   node tools/balance.mjs --layout quarry       play another farm layout (data/layouts.js)
//   node tools/balance.mjs --fish-skill 0.7      a worse fisher (1 = average)
//   node tools/balance.mjs --out balance.md --json balance.json
//   node tools/balance.mjs --check               exit code 1 if any balance check warns
//   node tools/balance.mjs --json base.json      (on main) save a run to compare against, then on a branch:
//   node tools/balance.mjs --compare base.json --gate   before/after table; exit 1 on a NEW warning
//
// The bot teleports instead of walking and never gets hurt in the mine, but pays game time for
// every action (TIME below) and spends energy through the real interactions. It ignores gifts
// and friendship rewards. Change data/*.js, rerun, compare.
import { pathToFileURL } from 'node:url';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

// ---- Options ----
const argv = process.argv.slice(2);
const opt = (name, dflt) => { const i = argv.indexOf(`--${name}`); return i < 0 ? dflt : argv[i + 1]; };
const flag = (name) => argv.includes(`--${name}`);
const DAYS = +opt('days', 112), RUNS = +opt('runs', 5), STRATEGY = opt('strategy', 'full');
const FISH_SKILL = +opt('fish-skill', 1), OUT = opt('out', null), JSON_OUT = opt('json', null), CHECK = flag('check');
const COMPARE = opt('compare', null), GATE = flag('gate'), LAYOUT = opt('layout', 'open');

// Game minutes each bot action costs, walking included.
// Energy per action, matching systems/farming.js and systems/fishing.js.
const COST = { newTile: 4, cast: 8 };
const TIME = { tile: 1, travel: 6, forage: 3, cast: 10, rock: 1.5, pet: 1, chore: 2 };
const BEDTIME = 24 * 60;

// Fruit saplings, best return first; planted south of the field (TREE_SLOTS).
const ORCHARD = ['figtree', 'peartree', 'nectarinetree', 'persimmontree', 'plumtree', 'loquattree'];

// What the bot saves up for, in order. Upgrade lines (can, hoe, rod, house) buy their next tier.
const STRATEGIES = {
  full: ['furnace', 'can', 'coop', 'grassstarter', 'grassstarter', 'chicken', 'chicken', 'sprinkler', 'sprinkler', 'sprinkler', 'sprinkler', 'crock', 'crock', 'kiln', 'house',
    'barn', 'pail', 'cow', 'cow', 'churn', 'crock', 'goat', 'goat', 'vat', 'silo', 'lightningrod', 'lightningrod', ...Array(9).fill('sprinkler2'), 'greenhouse', 'shed', ...ORCHARD, 'stable', 'lodge:club', 'bigcoop', 'duck', 'duck', 'duck', 'duck', ...Array(14).fill('sprinkler2'), 'hoe', 'axe', 'pick', 'rod', 'can', 'pick',
    'chicken', 'chicken', 'crock', 'crock', 'crock', 'house', 'lamps', 'lift', 'pond', 'crabpot', 'crabpot', 'house', 'stalls', 'reno:corner', 'reno:south', 'reno:attic', 'reno:dining',
    'brewbarrel', 'brewbarrel', 'eggpress', 'beebox', 'beebox', 'dryer', 'smoker', 'mushroomlog',   // wood-hungry, so last
    // v28: more livestock. The big coop comes in year one like a player's; the rest take hundreds of wood, so they come last.
    'bigbarn', 'cow', 'cow', 'goat', 'goat',
    'deluxecoop', 'rabbit', 'rabbit', 'deluxebarn', 'shears', 'sheep', 'sheep', 'pig', 'pig',
    'autopet:coop', 'autopet:barn',   // 149: once the animals are many, the rounds are done by machine
    // v30: the mill needs cloth, so a loom comes first. v63: the shed comes right after the greenhouse, so machines go
    // inside it and the farm keeps room for buildings. The bot picks the first free spot from the bottom right.
    'lodge:saber', 'lodge:cutlass',   // v37: the lodge's weapons, skipped if the bot has not been deep enough
    'temper', 'temper', 'temper',   // v282: its weapon's tiers, each waiting (later) until its defeats and materials are in
    'gardenpot', 'gardenpot', 'gardenpot', 'gardenpot',   // v217: winter crops in the shed (cheap: stone and wood)
    'loom', 'mill', 'helperhut',   // the hut's 100 fiber come slowly from weeds
    'seedmaker',   // v216: learnt at Farming 9; until then the list goes on past it (GOAL later)
    // v168 (roadmap 75l): the late-game sinks, Stardew's obelisks and gold clock: two waystones, then the clock tower.
    'wayvillage', 'statue', 'wayhollow', 'clocktower'],   // v169: the fortune statue before the quartz-hungry waystone
  crops: ['furnace', 'can', 'sprinkler', 'sprinkler', 'sprinkler', 'sprinkler', 'house', 'hoe', ...Array(9).fill('sprinkler2'), 'greenhouse', ...ORCHARD, ...Array(14).fill('sprinkler2'), 'rod', 'can', 'house', 'lamps'],
};

// Warnings when the economy drifts from the design. Each returns a message or null.
const CHECKS = [
  ['One income source carries the game', (R) => { const top = R.sources[0]; return top && top.share > 0.5 ? `${top.name} is ${pct(top.share)} of all income (limit 50%).` : null; }],
  ['Quests and contests stay a side income', (R) => { const s = R.sources.filter((x) => x.name === 'quests' || x.name === 'contests').reduce((a, x) => a + x.share, 0); return s > 0.15 ? `Quests and contests are ${pct(s)} of income (limit 15%).` : null; }],
  ['Purchases last past year one', (R) => (R.goalsDone !== null && R.goalsDone <= 112 ? `Everything on the shopping list is bought by day ${R.goalsDone}; nothing is left to save for in year two.` : null)],
  // 361: with the list not finished, gold still piles up when what is next costs more than another year at the last season's pace would bring.
  ['Gold does not pile up', (R) => {
    if (R.endGold <= 20000) return null;
    if (R.goalsDone !== null) return `${fmt(R.endGold)} unspent at the end with nothing left to buy.`;
    const last = R.seasons.at(-1), far = R.next && R.next.cost > R.endGold + 112 * Math.max(0, last.incomePerDay);
    return far ? `${fmt(R.endGold)} unspent at the end; the only thing left to save for, ${R.next.goal}, costs ${fmt(R.next.cost)}, more than a year away.` : null;
  }],
  ['Winter is worth playing', (R) => { const w = R.seasons.filter((s) => s.season === 'Winter'), su = R.seasons.filter((s) => s.season === 'Summer'); if (!w.length || !su.length) return null; const wi = avg(w.map((s) => s.incomePerDay)), si = avg(su.map((s) => s.incomePerDay)); return wi < si * 0.3 ? `Winter earns ${fmt(wi)}/day, ${pct(wi / si)} of summer (limit 30%).` : null; }],
  ['Energy is a real limit', (R) => (R.energyLimited < 0.3 ? `Only ${pct(R.energyLimited)} of days end out of energy; energy may be too generous.` : null)],
  ['The first season is not a grind', (R) => { const sp = R.seasons[0]; return sp && sp.incomePerDay < 60 ? `Spring year 1 earns only ${fmt(sp.incomePerDay)}/day.` : null; }],
];

// ---- Load the game without a browser ----
let seed = 1;
Math.random = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
globalThis.performance ??= { now: () => Date.now() };

const SRC = resolve(dirname(new URL(import.meta.url).pathname), '../src');
const load = (p) => import(pathToFileURL(`${SRC}/${p}`).href);
const SYSTEMS = ['layouts', 'sites', 'professions', 'cooking', 'player', 'clock', 'effects', 'farming', 'seeds', 'forage', 'buildings', 'economy', 'npcs', 'fishing', 'upgrades', 'coop',
  'mine', 'health', 'gear', 'monsters', 'placeables', 'crafting', 'sprinklers', 'artisan', 'livestock', 'barn', 'skills', 'quests', 'festivals', 'village', 'greenhouse', 'mill', 'ponds', 'helpers', 'trees', 'giants', 'clearing', 'weather', 'farmPerks', 'pets', 'stable', 'house', 'clothing', 'treasure', 'guild', 'forge', 'books', 'pots', 'areas', 'duskmarch', 'catacombs', 'quarry', 'hidden', 'town', 'mail', 'restoration', 'orders', 'challenges', 'traditions', 'sights', 'firstweek'];
for (const s of SYSTEMS) await load(`systems/${s}.js`);

const { takeFind } = await load('systems/sights.js');
const { G } = await load('core/game.js');
const { emit } = await load('core/events.js');
const { runUpdaters } = await load('core/registry.js');
const { settle } = await load('core/landing.js');
// v240: the bot watches no cutscenes: each ends as it starts (in one, Use only moves the scene on).
const { finish: endCutscene } = await load('systems/cutscene.js');
(await load('core/events.js')).on('cutscene:start', () => endCutscene());
const { newState } = await load('core/state.js');
const { dateParts, today } = await load('core/time.js');
const { DIRS, TICK } = await load('core/constants.js');
const { RUN } = await load('data/animation.js');   // 180h
const { SOLID, MAPS } = await load('data/maps.js');
const { CROPS } = await load('data/crops.js');
const { FORAGE } = await load('data/forage.js');
const { FISH } = await load('data/fish.js');
const { PRODUCTS } = await load('data/products.js');
const { ARTISAN } = await load('data/artisan.js');
const { ITEMS } = await load('data/items.js');
const { HOTBAR } = await load('data/hotbar.js');
const { COOP, BARN, GREENHOUSE } = await load('data/upgrades.js');
const { RECIPES, PLACEABLES, MACHINES, SUPPLIES } = await load('data/crafting.js');
const { SKILLS } = await load('data/skills.js');
const { TREES, FRUIT } = await load('data/trees.js');
const { DEBRIS } = await load('data/clearing.js');
const { freeTile, grassTile } = await load('systems/clearing.js');
const { cutWildWeed } = await load('systems/forage.js');
const { WEATHER_ITEMS } = await load('data/weather.js');
const { LOOT_ITEMS, LOOT } = await load('data/loot.js');   // roadmap 85a: monster materials, an income line of their own
const { MONSTERS, livesIn } = await load('data/monsters.js');
const { act } = await load('systems/interact.js');
const { sleep } = await load('systems/days.js');
const { placePlayer, tileAt, tileOf, soilOf } = await load('systems/world.js');
const { placeKey, parsePlaceKey } = await load('core/tilekey.js');
const { greenhouseBuilt, orderGreenhouse } = await load('systems/greenhouse.js');
const { buy, ship, buySupply } = await load('systems/economy.js');
const { valueOf } = await load('systems/quality.js');
const { nextTier, buyUpgrade, orderCoop, affordable, buyCoal, buyMaterial } = await load('systems/upgrades.js');
const { buyChicken, collectEggs, buyFeed, flock } = await load('systems/coop.js');
const { PROJECTS } = await load('data/projects.js');
const { funded, fundProject } = await load('systems/projects.js');
const { RENOVATIONS } = await load('data/furniture.js');   // v170
const { buyRenovation, buyFurniture, weeklyStock, onSale } = await load('systems/house.js');
const { FURNITURE } = await load('data/furniture.js');   // v331
const { orderBarn, buyAnimal, buyHay, collectMilk, herd } = await load('systems/barn.js');
const { SITES, findSite, siteAt, noFit } = await load('systems/sites.js');
const { millIn, millCollect } = await load('systems/mill.js');
const { stockPond, collectRoe, giveAsk, canGive, takeFish } = await load('systems/ponds.js');
const { collectHut, chooseCave, collectCave } = await load('systems/helpers.js');
const { pending, choose } = await load('systems/professions.js');
const { cook, eat, kitchen } = await load('systems/cooking.js');
const { RAW_FOOD } = await load('data/food.js');   // v300: raw food gives energy
// The bot's professions (v34): the selling and yield picks, Stardew's usual money route.
const PICKS = { farming: ['tiller', 'artisan'], ranching: ['rancher', 'coopkeeper'], foraging: ['forester', 'lumberjack'], mining: ['miner', 'blacksmith'], fishing: ['fisher', 'angler'], combat: ['fighter', 'brute'] };
const { HOMES, homeOf, level, noRoom, buyLivestock, orderLevel, buyTool, penOf, buyAutoPetter, hasAutoPetter } = await load('systems/livestock.js');
const { AUTOPETTER } = await load('data/upgrades.js');
const { craft, learnt } = await load('systems/crafting.js');
const { isPot, potDaysLeft } = await load('systems/gardenpots.js');   // v217
await load('systems/surprises.js');   // v218: overnight surprises (a fairy, a meteorite, an owl, a figure)
const { startLayout } = await load('systems/layouts.js');
const { patPet, fillBowl } = await load('systems/pets.js');
const { orderStable } = await load('systems/stable.js');
const { STABLE, COAL_COST, MATERIAL_COST } = await load('data/upgrades.js');
const BAR_ORE = { copperbar: 'copper', ironbar: 'iron' };
const { pickUp } = await load('systems/placeables.js');
const { accepted, loadMachine, collectMachine, takes } = await load('systems/artisan.js');
const { canDeliver, deliver } = await load('systems/quests.js');
const { openBox, pullPrize } = await load('systems/market.js');   // v69
const { ordersOpen, orderItems, takeOrder, handIn } = await load('systems/orders.js');
const { sableHere, challengeItems, takeChallenge, handInChallenge, buyMoon } = await load('systems/challenges.js');
const { CHALLENGES } = await load('data/challenges.js');
const { ORDERS } = await load('data/orders.js');
const { BUNDLES, stillNeeds, bundleDone, donate, payVault } = await load('systems/restoration.js');
const { HALL } = await load('data/family.js');
const { festivalToday, festivalOpen, contestItems, enterContest, nextFestival, grangeItems, grangeKind, judgeGrange, buyStall, stallOwned } = await load('systems/festivals.js');
const { showable, showScore, enterShow } = await load('systems/show.js');   // 146: the livestock class
const { MINE, enterMine, leaveMine, checkpoints } = await load('systems/mine.js');
const { distances } = await load('systems/hollowGen.js');
await load('systems/floors.js');   // v376 (roadmap 121a): the marked ladders and the floor types' chests, as a player sees them   // v366 (roadmap 120a): what is reachable on a floor
const { slimes, hitMonster, damageOf, surface } = await load('systems/monsters.js');   // roadmap 83c: gel for a pond ask; 85d1: surface
const { skillLevel } = await load('systems/skills.js');
const { bombs, throwBomb, openChest, crackGeode, GEODES } = await load('systems/treasure.js');
const { buyGear, owns, nextWeaponTier, temperBlocks, temper } = await load('systems/guild.js');   // v282: temper
const { bless } = await load('systems/traditions.js');   // v110: the wishing stone
const { LODGE_SHOP } = await load('data/guild.js');
const { readBook } = await load('systems/books.js');
const { finishReel, stepReel, buyBait } = await load('systems/fishing.js');
const { buyBoathouse, boathouseOpen } = await load('systems/mere.js');   // v161: Garrow's counter
const { placePot, usePot, panAt } = await load('systems/pots.js');
const { pickAreaForage } = await load('systems/areas.js');
const { hitQuarryRock, bridgeOpen } = await load('systems/quarry.js');
const { chopStump } = await load('systems/hidden.js');
const { openToday } = await load('systems/town.js');
const { readLetter } = await load('systems/mail.js');
const { SHOPS } = await load('data/town.js');
const REACT = 0.25;   // seconds between the bot's decisions on the catch bar (an average player)
const { BOOKS } = await load('data/books.js');

// ---- Helpers ----
const S = () => G.S;
const fmt = (n) => `${Math.round(n).toLocaleString('en-US')}g`;
const pct = (x) => `${Math.round(x * 100)}%`;
const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const median = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const dayName = (d) => { const p = dateParts(d); return `${p.season} ${p.d}${p.year > 1 ? `, Y${p.year}` : ''}`; };
const spend = (m) => { S().time += m; };
// 180h: a trip on foot, run while the energy is there to spare (above RUN_SPARE: mornings, before the day's work needs it): RUN.speed
// times quicker, 1 energy per RUN.every real seconds (TICK real seconds a 10 game minutes). Walked otherwise.
const RUN_SPARE = 150;
let ranFor = 0;
const travel = (m) => {
  const s = S();
  if (s.energy <= RUN_SPARE) return spend(m);
  spend(m / RUN.speed);
  ranFor += (m / RUN.speed) * (TICK / 10);
  while (ranFor >= RUN.every && s.energy > 0) { ranFor -= RUN.every; s.energy--; }
};
const late = () => S().time >= BEDTIME;
const DECOR_SPARE = 50000;   // v331: gold kept beyond the next goal before the bot buys furniture

function standFacing(map, tx, ty) {
  for (const [dir, [dx, dy]] of Object.entries(DIRS)) {
    const sx = tx - dx, sy = ty - dy, t = tileAt(sx, sy, map);
    if (t && !SOLID.has(t)) { placePlayer(map, sx, sy, dir); return true; }
  }
  return false;
}
function use(map, tx, ty, item) {
  if (!standFacing(map, tx, ty)) return false;
  S().slot = HOTBAR.indexOf(item);
  G.anim = null;   // v75: Use waits out a tool swing; the bot pays game time per action instead
  act();
  settle('you');   // v425: and the swing lands (core/landing.js)
  G.talking = null;   // bumping into a neighbour opens a talk; there is no dialog to close it
  return true;
}

// Field: 3x3 blocks; the centre of each block is kept free for a sprinkler.
const CENTRES = [[7, 7], [10, 7], [13, 7], [16, 7], [19, 7], [7, 10], [10, 10], [13, 10], [16, 10]];
const FIELD = CENTRES.flatMap(([cx, cy]) => [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].map(([a, b]) => [cx + a, cy + b]));
const GH_CENTRES = []; for (const cy of [5, 8]) for (let cx = 3; cx <= 21; cx += 3) GH_CENTRES.push([cx, cy]);
const GH_FIELD = GH_CENTRES.flatMap(([cx, cy]) => [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].map(([a, b]) => [cx + a, cy + b]));
const PLOTS = { farm: { field: FIELD, centres: CENTRES, well: [12, 3] }, greenhouse: { field: GH_FIELD, centres: GH_CENTRES, well: [2, 12] } };
const TREE_SLOTS = [[8, 12], [10, 12], [12, 12], [9, 14], [11, 14], [13, 14]];   // clear of the animal yards
const MACHINE_SLOTS = []; for (let y = 5; y <= 9; y++) for (let x = 1; x <= 5; x++) MACHINE_SLOTS.push([x, y]);
// v338 (roadmap 117d): bee boxes stand on the grass strip between the path and the field (row 5), spaced out: the
// path above to stand on, the field's top row within reach for their flower, clear of the land buildings take.
const BEE_SLOTS = [[8, 5], [11, 5], [14, 5]];
// v58: when the corner is full (or buildings wall its last tiles in), machines go along the farm's bottom edge, clear of the field.
const SPARE_SLOTS = []; for (let x = 15; x <= 21; x++) SPARE_SLOTS.push([x, 13]);
// Inside the shed (v30 shed map, floor x 4-19, y 3-11): rows of machines with walkways between and the door column free.
const SHED_SLOTS = []; for (const y of [4, 6, 8, 10]) for (let x = 5; x <= 18; x++) if (x !== 11) SHED_SLOTS.push([x, y]);

// ---- One simulated run ----
function simulate(runSeed) {
  seed = runSeed;
  G.S = newState(); G.paused = false; G.lock = false; G.fishing = null;
  G.S.layout = LAYOUT; startLayout(G.S);
  emit('game:reset'); emit('game:loaded');

  const goals = [...STRATEGIES[STRATEGY]];
  const log = { income: {}, spend: {}, purchases: [], skipped: [], days: [], goalsDone: null };
  const add = (book, k, v) => { if (v > 0) book[k] = (book[k] || 0) + v; };
  const track = (k, fn) => { const g0 = S().gold; const r = fn(); add(log.spend, k, g0 - S().gold); add(log.income, k, S().gold - g0); return r; };
  // v46: shops are in town with hours and closing days. The bot shops on the days a shop opens, before it shuts
  // (it fits the walk around its morning chores), and pays one walk to town and back a day.
  let tripDay = 0;
  const toTown = () => {   // 205: the day's find among the town's props is picked up on the way past
    if (tripDay === S().day) return;
    tripDay = S().day; travel(TIME.travel * 2); track('town finds', takeFind);
  };
  const goShop = (k) => {
    if (!openToday(k) || S().time >= SHOPS[k].close) return false;
    if (SHOPS[k].phone) return true;   // v47: Bram takes orders by phone, no walk
    toTown();
    return true;
  };

  // -- purchases --
  const GOAL = {
    can: { shop: 'smithy', cost: () => nextTier('can')?.cost, needs: () => nextTier('can')?.needs, ok: () => !!nextTier('can'), buy: () => track('upgrades', () => buyUpgrade('can')) },
    axe: { shop: 'smithy', cost: () => nextTier('axe')?.cost, needs: () => nextTier('axe')?.needs, ok: () => !!nextTier('axe'), buy: () => track('upgrades', () => buyUpgrade('axe')) },
    hoe: { shop: 'smithy', cost: () => nextTier('hoe')?.cost, needs: () => nextTier('hoe')?.needs, ok: () => !!nextTier('hoe'), buy: () => track('upgrades', () => buyUpgrade('hoe')) },
    rod: { shop: 'smithy', cost: () => nextTier('rod')?.cost, needs: () => nextTier('rod')?.needs, ok: () => !!nextTier('rod'), buy: () => track('upgrades', () => buyUpgrade('rod')) },
    pick: { shop: 'smithy', cost: () => nextTier('pick')?.cost, needs: () => nextTier('pick')?.needs, ok: () => !!nextTier('pick'), buy: () => track('upgrades', () => buyUpgrade('pick')) },   // v39
    house: { shop: 'carpenter', cost: () => nextTier('house')?.cost, needs: () => nextTier('house')?.needs, ok: () => !!nextTier('house'), buy: () => track('upgrades', () => buyUpgrade('house')) },
    coop: { shop: 'carpenter', cost: () => COOP.cost, needs: () => COOP.needs, ok: () => !S().built.coop, buy: () => track('buildings', orderCoop) },
    barn: { shop: 'carpenter', cost: () => BARN.cost, needs: () => BARN.needs, ok: () => !S().built.barn, buy: () => track('buildings', orderBarn) },
    stable: { shop: 'carpenter', cost: () => STABLE.cost, needs: () => STABLE.needs, ok: () => !S().built.stable, buy: () => track('buildings', orderStable) },
    greenhouse: { shop: 'carpenter', cost: () => GREENHOUSE.cost, needs: () => GREENHOUSE.needs, ok: () => !S().built.greenhouse, buy: () => track('buildings', orderGreenhouse) },
  };
  // v28: every animal for sale waits for its building and level, and is skipped when there is no room.
  for (const [k, d] of [...Object.entries(COOP.animals), ...Object.entries(BARN.animals)].filter(([, d]) => !d.hatched)) {
    const home = homeOf(k);
    GOAL[k] = { cost: () => d.cost, needs: () => ({}), wait: () => S().built[home] !== true || level(home) < d.level || S().levelUp[home],
      ok: () => !noRoom(k) || S().built[home] !== true || level(home) < d.level || S().levelUp[home], buy: () => track('animals', () => buyLivestock(k)) };
  }
  for (const [key, home, lv] of [['bigcoop', 'coop', 1], ['deluxecoop', 'coop', 2], ['bigbarn', 'barn', 1], ['deluxebarn', 'barn', 2]]) {
    const def = HOMES[home].def.levels[lv];
    GOAL[key] = { shop: 'carpenter', cost: () => def.cost, needs: () => def.needs, wait: () => S().built[home] !== true || level(home) < lv - 1 || S().levelUp[home],
      ok: () => level(home) < lv, buy: () => track('buildings', () => orderLevel(home)) };
  }
  for (const k of Object.keys(BARN.tools)) GOAL[k] = { cost: () => BARN.tools[k].cost, needs: () => ({}), ok: () => !S().ranch[k], buy: () => track('upgrades', () => buyTool(k)) };
  for (const home of ['coop', 'barn']) GOAL[`autopet:${home}`] = { cost: () => AUTOPETTER.cost, needs: () => ({}), ok: () => S().built[home] === true && !hasAutoPetter(home), buy: () => track('upgrades', () => buyAutoPetter(home)) };   // 149
  for (const [k, s] of Object.entries(SITES).filter(([, x]) => x.placed)) {
    GOAL[k] = { shop: 'carpenter', cost: () => s.def.cost, needs: () => s.def.needs, ok: () => !S().built[k],
      site: true, buy: () => track('buildings', () => { const at = botSite(k); GOAL[k].noSite = !at; return !!at && siteAt(k, 'new', at.x, at.y); }) };
  }
  GOAL.grassstarter = { shop: 'store', cost: () => SUPPLIES.grassstarter, needs: () => ({}), ok: () => true, buy: () => track('saplings', () => buySupply('grassstarter', 1)) };
  // v170: renovations at Bram's (reno:<key>).
  for (const k of Object.keys(RENOVATIONS)) GOAL[`reno:${k}`] = { cost: () => RENOVATIONS[k].cost, needs: () => ({}), ok: () => !S().house.renos.includes(k), buy: () => track('upgrades', () => buyRenovation(k)) };
  for (const k of Object.keys(PROJECTS)) GOAL[k] = { cost: () => PROJECTS[k].cost, needs: () => PROJECTS[k].needs, ok: () => !funded(k), buy: () => track('projects', () => fundProject(k)) };
  for (const k of Object.keys(TREES)) GOAL[k] = { shop: 'store', cost: () => TREES[k].cost, needs: () => ({}), ok: () => true, buy: () => track('saplings', () => buySupply(k, 1)) };
  // v37: weapons from the Wardens' Lodge; skipped when the bot has not reached the floor that sells them.
  for (const o of LODGE_SHOP) GOAL[`lodge:${o.key}`] = { cost: () => o.cost, needs: () => ({}), ok: () => !owns(o.key) && S().mineDeepest >= o.floor, buy: () => track('weapons', () => buyGear(o.key)) };
  // v282 (roadmap 93c): the next tier of the weapon in use. It steps aside (later) until the defeats and materials are
  // in, which come from the bot's mine trips; it ends once the weapon is at the top.
  GOAL.temper = { cost: () => nextWeaponTier(S().weapon)?.gold || 0, needs: () => ({}), ok: () => !!nextWeaponTier(S().weapon),
    later: () => temperBlocks(S().weapon).some((b) => b !== 'gold'), buy: () => track('weapons', () => temper(S().weapon)) };
  for (const k of Object.keys(RECIPES)) GOAL[k] = { cost: () => RECIPES[k].cost, needs: () => RECIPES[k].needs, ok: () => true, later: () => !learnt(RECIPES[k]) || (RECIPES[k].needs.goldbar && !(S().bag.goldbar >= RECIPES[k].needs.goldbar)), buy: () => track('crafting', () => craft(k)) };   // v216 later: a recipe a skill has not taught yet, or (the bot never digs for gold) one whose gold bar it does not hold yet

  // v216: the goal the bot is working towards: the first one not stepping aside for a skill it has not learnt.
  const nextGoal = () => goals.find((k) => !GOAL[k].later?.());
  const missingMats = () => {
    const key = nextGoal(), g = key && GOAL[key];
    if (!g || !g.ok()) return {};
    // Bars the bot does not have yet become the 5 ore and 1 coal each takes at the furnace.
    const raw = {};
    for (const [k, n] of Object.entries(g.needs() || {})) {
      const ore = BAR_ORE[k], short = Math.max(0, n - (S().bag[k] || 0));
      if (!ore) { raw[k] = (raw[k] || 0) + n; continue; }
      if (short) { raw[ore] = (raw[ore] || 0) + short * 5; raw.coal = (raw.coal || 0) + short; }
    }
    return Object.fromEntries(Object.entries(raw).filter(([k, n]) => (S().bag[k] || 0) < n).map(([k, n]) => [k, n - (S().bag[k] || 0)]));
  };
  // Coal: buy it from Bram when the gold is there (the kiln makes more from wood once it is built).
  function getCoal() {
    const need = missingMats().coal || 0, s = S();
    if (need && s.gold > COAL_COST * need + 500 && goShop('smithy')) track('coal', () => buyCoal(need));
  }
  // Wood and stone: bought from Bram when the gold is there with the purchase itself still affordable.
  function getMaterials() {
    const m = missingMats(), s = S(), g = GOAL[nextGoal()];
    for (const k of Object.keys(MATERIAL_COST)) {
      const need = m[k] || 0, cost = MATERIAL_COST[k] * need;
      if (need && g && s.gold > cost + (g.cost() || 0) + 500 && goShop('carpenter')) track('materials', () => buyMaterial(k, need));
    }
  }
  function purchases(reserve) {
    let i = 0;
    while (i < goals.length) {
      const key = goals[i], g = GOAL[key];
      if (g.later?.()) { i++; continue; }   // v216: a recipe a skill has not taught yet stays on the list; the rest goes on
      if (!g.ok()) { goals.splice(i, 1); continue; }
      if (g.wait?.()) return;
      // A full farm: no spot left for this building, so the list moves on before any material is gathered for it.
      if (g.site && !siteExists(key)) { log.skipped.push({ goal: key, day: S().day }); goals.splice(i, 1); continue; }
      if (!affordable(g.cost() + reserve, g.needs()) || (g.shop && !goShop(g.shop))) return;
      if (!g.buy()) {   // a spot that looked clearable but is not (a placed machine in the way): skipped too
        if (g.noSite) { log.skipped.push({ goal: key, day: S().day }); goals.splice(i, 1); continue; }
        return;
      }
      log.purchases.push({ goal: key, day: S().day });
      goals.splice(i, 1);
    }
    if (goals.length) return;
    if (log.goalsDone === null) log.goalsDone = S().day;
  }

  // v331 (roadmap 114): furnishing, like a player once the farm pays well. With DECOR_SPARE more than the next goal costs,
  // one new piece a day at the catalogue: this week's collector's pieces first (they go away), then the cheapest piece
  // always on sale that the farm does not have yet. It does not place them (the house is not in the simulation).
  function decorate() {
    const s = S(), g = GOAL[nextGoal()], spare = s.gold - (g?.cost() || 0) - DECOR_SPARE;
    if (spare <= 0) return;
    const want = (k) => onSale(k, s) && !s.house.owned.includes(k) && FURNITURE[k].cost <= spare;
    const k = weeklyStock(s.day).find(want) || Object.keys(FURNITURE).filter((x) => !FURNITURE[x].stock && want(x)).sort((a, b) => FURNITURE[a].cost - FURNITURE[b].cost)[0];
    if (k) track('furniture', () => buyFurniture(k));
    // 180i: a festival's looks (style cards, festival clothes) from the same spare gold, while its stall is open
    const f = festivalToday(), looks = (f?.stall || []).filter((it) => (it.style || it.wear) && !stallOwned(it, s) && it.cost <= spare);
    if (!looks.length) return;
    if (s.time < 9 * 60) s.time = 9 * 60;   // the stalls open with the festival, as village() waits for a contest
    if (festivalOpen()) for (const it of looks) track('looks', () => buyStall(it.key));
  }

  // Whether botSite would find a spot, without clearing anything.
  function siteExists(k) {
    if (findSite(k)) return true;
    const { w, h } = SITES[k].def.footprint;
    for (let y = 13; y >= 5; y--) for (let x = 22 - w; x >= 1; x--) if (/^Clear the/.test(noFit(k, x, y) || '')) return true;
    return false;
  }
  // A spot for a new building: a free one, or else one where only debris is in the way (cleared first).
  function botSite(k) {
    if (k === 'helperhut') {   // the helpers reach 8 tiles: as close to the middle of the field as fits
      const mx = FIELD.reduce((a, [x]) => a + x, 0) / FIELD.length, my = FIELD.reduce((a, [, y]) => a + y, 0) / FIELD.length, spots = [];
      for (let y = 5; y < 14; y++) for (let x = 1; x < 22; x++) if (!noFit(k, x, y)) spots.push([x, y]);
      spots.sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my));
      if (spots.length) return { x: spots[0][0], y: spots[0][1] };
    }
    const free = findSite(k);
    if (free) return free;
    const { w, h } = SITES[k].def.footprint;
    for (let y = 13; y >= 5; y--) for (let x = 22 - w; x >= 1; x--) {
      if (!/^Clear the/.test(noFit(k, x, y) || '')) continue;
      for (let ty = y; ty < y + h; ty++) for (let tx = x; tx < x + w; tx++) clear('farm', tx, ty);
      if (!noFit(k, x, y)) return { x, y };
    }
    return findSite(k);   // clearing for one spot can free another
  }

  // Clears debris or a wild tree from a farm tile with the right tool. False if it cannot (yet).
  function clear(map, x, y) {
    const s = S(), k = `${x},${y}`;
    if (map !== 'farm') return true;
    for (let guard = 0; s.debris[k] && guard < 20; guard++) {
      const d = s.debris[k], def = DEBRIS[d.kind], young = d.kind === 'alder' && d.stage < 4;
      if (def.axe && s.upgrades.axe < def.axe) return false;
      if (def.pick && s.upgrades.pick < def.pick) return false;   // a boulder waits for the steel pickaxe
      const tool = young ? 'axe' : def.tools.includes('sword') ? 'sword' : def.tools[0];
      if (tool !== 'sword' && s.energy < 2) return false;
      use(map, x, y, tool); spend(TIME.tile);
    }
    return !s.debris[k];
  }

  // -- placing crafted things --
  function placeKit() {
    const s = S(), maps = greenhouseBuilt() ? ['farm', 'greenhouse'] : ['farm'];
    for (const kind of ['sprinkler2', 'sprinkler']) {
      for (const map of maps) for (const [cx, cy] of PLOTS[map].centres) {
        if (s.kit[kind] <= 0) break;
        const here = s.placed[placeKey(map, cx, cy)];
        if (here && (here.kind === 'sprinkler2' || kind === 'sprinkler')) continue;
        if (here) { standFacing(map, cx, cy); pickUp(cx, cy); }   // swap a copper sprinkler for an iron one
        if (!clear(map, cx, cy)) continue;
        s.kitSel = kind; use(map, cx, cy, 'kit');
      }
    }
    for (const kind of Object.keys(TREES)) {
      for (const [x, y] of TREE_SLOTS) {
        if (s.kit[kind] <= 0) break;
        if (s.placed[`${x},${y}`] || !clear('farm', x, y)) continue;
        s.kitSel = kind; use('farm', x, y, 'kit');
      }
    }
    // v63: once the shed stands, machines go inside it (lightning rods and the silo stay out), so the farm keeps
    // its room for buildings. Before that, the corner and then the spare tiles.
    const shed = S().built.shed === true;
    for (const kind of [...Object.keys(MACHINES), 'silo', 'gardenpot']) {   // v217: garden pots too
      if (shed && kind !== 'lightningrod' && kind !== 'silo' && kind !== 'beebox') {   // v338: bee boxes stay by the field for its flowers
        for (const [x, y] of SHED_SLOTS) {
          if (s.kit[kind] <= 0) break;
          if (s.placed[`shed:${x},${y}`]) continue;
          s.kitSel = kind; use('shed', x, y, 'kit');
        }
      }
      for (const [x, y] of kind === 'beebox' ? BEE_SLOTS : [...MACHINE_SLOTS, ...(shed ? [] : SPARE_SLOTS)]) {   // the spare tiles only once the corner is full or walled in; v338: bee boxes only on theirs
        if (s.kit[kind] <= 0) break;
        if (s.placed[`${x},${y}`] || !clear('farm', x, y)) continue;
        s.kitSel = kind; use('farm', x, y, 'kit');
      }
    }
  }

  // -- daily chores --
  function animals() {
    const s = S();
    collectEggs(); collectMilk();
    if (s.chickens.length && s.feed < s.chickens.length * 2) track('feed', () => buyFeed(Math.min(Math.floor(s.gold / COOP.feedCost), s.chickens.length * 7)));
    if (s.animals.length && s.hay < s.animals.length * 2) track('hay', () => buyHay(Math.min(Math.floor(s.gold / BARN.hayCost), s.animals.length * 7)));
    // Grass starters go into the animal yards, where the animals graze them instead of eating bought feed and hay.
    for (const yard of [COOP.yard, BARN.yard]) for (let y = yard.y0; y <= yard.y1 && s.kit.grassstarter > 0; y++) for (let x = yard.x0; x <= yard.x1 && s.kit.grassstarter > 0; x++) {
      if (!grassTile(x, y)) continue;
      s.kitSel = 'grassstarter'; use('farm', x, y, 'kit'); spend(TIME.tile);
    }
    runUpdaters(0);   // places chickens and animals in their yards, or on their floors on a wet or winter day (137e)
    // Each is petted where it stands; when two share a tile, the game picks the one not yet petted (livestock.js pick).
    const back = { map: S().map, x: S().x, y: S().y, dir: S().dir };
    for (const [group, home] of [[flock, 'coop'], [herd, 'barn']]) {
      const map = penOf(home).map;
      if (hasAutoPetter(home)) continue;   // 149: the machine did it this morning
      group.forEach((a) => { const t = tileOf(a.x, a.y); use(map, t.tx, t.ty, 'hoe'); spend(TIME.pet); });
    }
    if (S().map !== back.map) { placePlayer(back.map, 0, 0, back.dir); Object.assign(S(), back); }   // out of the coop or barn again
  }

  // The pet: a pat and a full water bowl every morning (both free; a can of water each day).
  function pet() { patPet(); if (S().water > 0) fillBowl(); spend(TIME.pet); }

  // Saving up for something that needs wood: chop alders, stumps and twigs anywhere on the farm.
  function chopWood() {
    const s = S();
    for (const [k, d] of Object.entries(s.debris || {})) {
      if (!missingMats().wood || s.energy < 30 || late()) return;
      if ((d.kind === 'alder' && d.stage >= 4) || d.kind === 'oldtree' || d.kind === 'alderstump' || d.kind === 'twig') clear('farm', ...k.split(',').map(Number));   // young alders give no wood
    }
  }
  // Alder cones from felled trees go back into open grass away from the field, so wood keeps coming.
  function plantCones() {
    const s = S(), trees = () => Object.values(s.debris || {}).filter((d) => d.kind === 'alder').length;
    // At most 20 alders (the wild limit), so open ground is left for buildings.
    for (let y = 13; y >= 6 && s.kit.alderseed > 0 && trees() < 20; y--) for (let x = 21; x >= 1 && s.kit.alderseed > 0 && trees() < 20; x--) {
      if (FIELD.some(([fx, fy]) => fx === x && fy === y) || !freeTile(x, y)) continue;
      s.kitSel = 'alderseed'; use('farm', x, y, 'kit'); spend(TIME.tile);
    }
  }

  // Pick ripe fruit; chop giant crops so their tiles can be replanted.
  function orchard() {
    const s = S();
    for (const [k, p] of Object.entries(s.placed)) {
      if (!TREES[p.kind] || !p.fruit) continue;
      const { map, x, y } = parsePlaceKey(k);
      use(map, x, y, 'hoe'); spend(TIME.pet);
    }
    for (const k of Object.keys(s.giants)) {
      const [x, y] = k.split(',').map(Number);
      if (s.energy >= 6) { use('farm', x, y, 'hoe'); spend(TIME.chore); }
    }
  }

  function machines(reserved) {
    const s = S();
    for (const [k, p] of Object.entries(s.placed)) {
      if (!MACHINES[p.kind]) continue;
      const { map, x, y } = parsePlaceKey(k);
      standFacing(map, x, y);
      // The furnace and kiln finish at once, so they run until the bag runs out.
      for (let i = 0; i < (MACHINES[p.kind].nights ? 1 : 40); i++) {
        if (p.item && p.nights <= 0) collectMachine(x, y);
        if (p.item) break;
        // The kiln only burns wood the next purchase can spare, and only while coal is short.
        if (p.kind === 'loom' && !missingMats().cloth) break;   // cloth is only woven for a purchase, from fiber (wool sells)
        if (p.kind === 'kiln') { const m = missingMats(), goalWood = GOAL[nextGoal()]?.needs?.()?.wood || 0; if (!m.coal || s.bag.wood - 10 < goalWood) break; }
        // v216: a crop goes into the seed maker only when two of its seeds are worth more than the crop sells for, it is
        // in season, and the bot is short of its seeds (fewer than 10): seeds it will plant, not a pile of them.
        const worthSeeding = (it) => p.kind !== 'seedmaker' || (CROPS[it].seed * 2 > ITEMS[it].sell && CROPS[it].seasons.includes(today().season) && (s.seeds[it] || 0) < 10);
        // v216: a load also leaves what it takes besides the item (the smoker's and furnace's coal) for the next purchase.
        const goalNeeds = GOAL[nextGoal()]?.needs?.() || {};
        const spares = (it) => Object.entries(takes(p.kind, it)).every(([k, n]) => k === it || s.bag[k] - n >= (goalNeeds[k] || 0));
        const options = accepted(x, y).filter((it) => s.bag[it] > (reserved[it] || 0) && !(p.kind === 'loom' && it === 'wool') && worthSeeding(it) && spares(it)).sort((a, b) => ITEMS[b].sell - ITEMS[a].sell);
        if (!options.length || !loadMachine(x, y, options[0])) break;
      }
      spend(TIME.pet);
    }
  }

  const tile = (map, x, y) => soilOf(map)[`${x},${y}`];
  // Profit per day over the days left; regrowing crops count every harvest they can still make.
  const perDay = (k, left = 28) => {
    const c = CROPS[k], y = c.yield || 1;
    if (!c.regrow) return (c.sell * y - c.seed) / c.days;
    const harvests = left < c.days ? 0 : 1 + Math.floor((left - c.days) / c.regrow);
    return (harvests * c.sell * y - c.seed) / Math.max(left, c.days);
  };
  // v338 (roadmap 117d): flower honey. One field tile within reach (MACHINES.beebox.auto.flower) of each outdoor bee
  // box (one tile serves every box near it) grows the flower whose honey sells best and can still bloom this season,
  // and is left standing once ripe, for the bees.
  function flowerTiles() {
    const s = S(), r = MACHINES.beebox.auto.flower, out = [];
    const d2 = ([ax, ay], [bx, by]) => (ax - bx) ** 2 + (ay - by) ** 2;
    for (const [k, p] of Object.entries(s.placed)) {
      if (p.kind !== 'beebox' || k.includes(':')) continue;
      const at = k.split(',').map(Number);
      if (out.some((t) => d2(t, at) <= r * r)) continue;
      const near = FIELD.filter((t) => d2(t, at) <= r * r).sort((a, b) => d2(a, at) - d2(b, at))[0];
      if (near) out.push(near);
    }
    return out;
  }
  const isFlowerTile = (map, x, y) => map === 'farm' && flowerTiles().some(([fx, fy]) => fx === x && fy === y);
  function bestFlower() {
    const d = today(), left = 28 - d.d;
    return Object.keys(CROPS).filter((k) => CROPS[k].flower && !CROPS[k].shop && CROPS[k].seasons.includes(d.season) && CROPS[k].days <= left)
      .sort((a, b) => CROPS[b].sell - CROPS[a].sell)[0] || null;
  }
  // Outdoors: the best crop that can still ripen this season. In the greenhouse: the best crop we
  // have seeds for or can buy now, whatever the season.
  function bestCrop(map) {
    const d = today(), left = 28 - d.d, s = S();
    const ok = map === 'greenhouse'
      ? (k) => !CROPS[k].packet && !CROPS[k].shop && (s.seeds[k] > 0 || CROPS[k].seasons.includes(d.season))
      : (k) => !CROPS[k].packet && !CROPS[k].shop && CROPS[k].seasons.includes(d.season) && CROPS[k].days <= left;   // v64: not the Oasis's seeds
    const span = map === 'greenhouse' ? 28 : left;
    return Object.keys(CROPS).filter(ok).sort((a, b) => perDay(b, span) - perDay(a, span))[0] || null;
  }
  // v217: garden pots: pick what is ripe, plant the best crop for an indoor bed (the seeds the bot holds, or ones
  // the stall sells today), water the rest from the can. Pots stand in the shed, so a trip there once a day.
  function tendPots() {
    const s = S(), pots = Object.entries(s.placed).filter(([, p]) => isPot(p));
    if (!pots.length) return;
    travel(TIME.travel);
    for (const [k, p] of pots) {
      const { map, x, y } = parsePlaceKey(k);
      if (p.crop && (p.crop.dead || potDaysLeft(p) === 0)) use(map, x, y, 'hoe');   // picks a ripe crop or clears a dead one
      if (!p.crop) {
        const crop = bestCrop('greenhouse');
        if (crop && (s.seeds[crop] > 0 || (CROPS[crop].seasons.includes(today().season) && goShop('store') && track('seeds', () => buy(crop, 1))))) { s.seedSel = crop; use(map, x, y, 'seeds'); }
      }
      if (p.crop && !p.crop.dead && !p.w && s.water > 0 && s.energy >= 2) use(map, x, y, 'can');
      spend(TIME.tile);
    }
  }
  // v60: a crop an open bundle still needs, in season, not in the bag and not already growing: one tile of it.
  function bundleCrop(map) {
    if (map !== 'farm') return null;
    const s = S(), d = today(), left = 28 - d.d;
    const growing = new Set(Object.values(s.soil).map((t) => t.crop?.type).filter(Boolean));
    for (const key of Object.keys(BUNDLES)) {
      if (bundleDone(key)) continue;
      for (const k of Object.keys(stillNeeds(key))) {
        const c = CROPS[k];
        if (c && c.seasons.includes(d.season) && c.days <= left && !(s.bag[k] > 0) && !growing.has(k)) return k;
      }
    }
    return null;
  }
  function plant(map, x, y) {
    const s = S(), crop = (isFlowerTile(map, x, y) && bestFlower()) || bundleCrop(map) || bestCrop(map);
    if (!crop) return false;
    // Spread rich soil booster first once the farm can afford it (it stays in the soil).
    const t = tile(map, x, y);
    if (t && !t.fert && s.kit.booster3 > 0) { s.kitSel = 'booster3'; use(map, x, y, 'kit'); }   // v62: Sable's heirloom boosters first
    else if (t && !t.fert && s.gold > 3000 && (s.kit.booster2 > 0 || (goShop('store') && track('fertilizer', () => buySupply('booster2', 1))))) { s.kitSel = 'booster2'; use(map, x, y, 'kit'); }
    if (s.seeds[crop] <= 0 && !(goShop('store') && track('seeds', () => buy(crop, 1)))) return false;
    s.seedSel = crop; use(map, x, y, 'seeds');
    return !!tile(map, x, y)?.crop;
  }
  function water(map, x, y) {
    const s = S();
    if (s.water <= 0) { use(map, ...PLOTS[map].well, 'can'); travel(TIME.travel); }
    if (s.energy < 2) return false;
    use(map, x, y, 'can');
    return true;
  }
  // Harvest, clear, replant and water. With expand, also till new tiles while energy and gold allow.
  function farm(map, expand) {
    const s = S(), field = PLOTS[map].field;
    for (const [x, y] of field) {
      const t = tile(map, x, y);
      if (!t?.crop) continue;
      if (t.crop.dead) { if (s.energy >= 1) { use(map, x, y, 'hoe'); spend(TIME.tile); } continue; }
      if (t.crop.age >= (t.crop.need || CROPS[t.crop.type].days) && !(CROPS[t.crop.type].flower && isFlowerTile(map, x, y))) { use(map, x, y, 'hoe'); spend(TIME.tile); }   // v338: the bees' flower stays
    }
    for (const [x, y] of field) {
      const t = tile(map, x, y);
      if (t && !t.crop && plant(map, x, y)) spend(TIME.tile);
      const u = tile(map, x, y);
      if (u?.crop && !u.crop.dead && !u.w && u.crop.age < (u.crop.need || CROPS[u.crop.type].days)) { if (!water(map, x, y)) return; spend(TIME.tile); }
    }
    if (!expand) return;
    for (const [x, y] of field) {   // 4 energy per new tile: till 2, water 2
      if (tile(map, x, y) || late()) continue;
      const crop = bestCrop(map);
      if (!crop || s.energy < COST.newTile || (s.seeds[crop] <= 0 && s.gold < CROPS[crop].seed + 50)) return;
      if (!clear(map, x, y)) continue;
      use(map, x, y, 'hoe');
      if (!tile(map, x, y)) return;
      plant(map, x, y); water(map, x, y); spend(TIME.tile * 2);
    }
  }
  // Seeds can only be bought in season, so stock the greenhouse for winter on the last day of autumn.
  function stockForWinter() {
    const s = S(), d = today();
    if (!greenhouseBuilt() || d.season !== 'Autumn' || d.d !== 28) return;
    const crop = bestCrop('farm') || Object.keys(CROPS).filter((k) => !CROPS[k].packet && CROPS[k].seasons.includes('Autumn')).sort((a, b) => perDay(b) - perDay(a))[0];
    const want = GH_FIELD.length * Math.floor(28 / CROPS[crop].days) - s.seeds[crop];
    const n = Math.min(want, Math.floor((s.gold * 0.6) / CROPS[crop].seed));
    if (n > 0 && goShop('store')) track('seeds', () => buy(crop, n));
  }
  // v46: the store shuts on Wednesdays and festival days, and before the evening: stock the day's seeds in the
  // morning (twice as many before a closed day), with a few spare for new tiles.
  function stockSeeds() {
    const s = S();
    if (!goShop('store')) return;
    const shutTomorrow = SHOPS.store.closed.includes(dateParts(s.day + 1).wd);
    for (const map of ['farm', ...(greenhouseBuilt() ? ['greenhouse'] : [])]) {
      const crop = bestCrop(map);
      if (!crop) continue;
      const free = PLOTS[map].field.filter(([x, y]) => { const t = tile(map, x, y); return t && (!t.crop || t.crop.dead || t.crop.age >= (t.crop.need || CROPS[t.crop.type].days) && !CROPS[t.crop.type].regrow); }).length;
      const want = (free + (map === 'farm' ? 12 : 0)) * (shutTomorrow ? 2 : 1) - s.seeds[crop];
      const n = Math.min(want, Math.floor((s.gold * 0.5) / CROPS[crop].seed));
      if (n > 0) track('seeds', () => buy(crop, n));
    }
  }

  // Farm layouts: break quarry rocks and crates, pick forage in the farm's wood.
  function layoutChores() {
    const s = S();
    // v218: an owl or a figure left by a night's surprise goes into the kit, out of the way of the field.
    for (const [k, p] of Object.entries(s.placed)) if (p.kind === 'stoneowl' || p.kind === 'oddfigure') { const { map, x, y } = parsePlaceKey(k); pickUp(x, y, map, true); }
    for (const f of [...(s.farmForage || [])]) { use('farm', f.x, f.y, 'hoe'); spend(TIME.forage); }
    for (const [k, d] of Object.entries(s.debris || {})) {
      if (!['copperrock', 'ironrock', 'crate', 'meteorite', 'boulder'].includes(d.kind)) continue;   // quarry ore and beach crates; v218: a meteorite; the layouts' boulders (steel pickaxe)
      if (d.kind === 'boulder' && s.upgrades.pick < DEBRIS.boulder.pick) continue;
      if (s.energy < 30 || late()) return;
      clear('farm', ...k.split(',').map(Number));
    }
  }

  function forage() {
    const s = S();
    if (!s.forage.length) return;
    travel(TIME.travel);
    for (const f of [...s.forage]) { use('wilds', f.x, f.y, 'hoe'); spend(TIME.forage); }
    // v43: the beach and the forest each take a walk there and back. v45: the grove and the railway once open.
    if (!s.gates.log && s.upgrades.axe >= 1) use('forest', 1, 12, 'axe');
    const open = { grove: s.gates.log, railway: s.gates.rubble };
    for (const map of ['beach', 'forest', 'mountain', 'grove', 'railway']) {
      const list = s.areaForage?.[map];
      if (open[map] === false || !list?.length || late()) continue;
      travel(TIME.travel * 2);
      for (const f of [...list]) { pickAreaForage(map, f.x, f.y); spend(TIME.forage); }
      // v45: the grove's stumps for hardwood while energy is spare
      if (map === 'grove') for (const k of Object.keys(s.groveStumps || {})) { const [x, y] = k.split(',').map(Number); while (s.groveStumps[k] && s.energy > 60 && !late()) { chopStump(x, y); settle('you'); spend(TIME.rock); } }
    }
  }

  // v42: pond chores: set crab pots on the pond's edge, empty and re-bait them (buying bait), pan the shimmer spot.
  const POT_SPOTS = [[17, 8], [18, 8], [19, 8], [16, 12], [17, 12]];
  function pond() {
    const s = S();
    for (const [x, y] of POT_SPOTS) if (s.kit.crabpot > 0 && !s.pots[`${x},${y}`]) placePot(x, y);
    const pots = Object.keys(s.pots);
    if (pots.length) {
      if ((s.bag.bait || 0) < pots.length && goShop('store')) track('bait', () => buyBait(10));
      for (const k of pots) { const [x, y] = k.split(',').map(Number); usePot(x, y); if (!s.pots[k].bait) usePot(x, y); }
      spend(TIME.chore);
    }
    if (s.shimmer && s.energy >= 4) { panAt(s.shimmer.x, s.shimmer.y); spend(TIME.chore); }
  }

  // v368 (roadmap 120c): a cast at the Flooded Galleries' water: the first water tile beside land on this floor.
  const caveSpot = () => {
    const g = MAPS.mine.grid;
    for (let y = 1; y < g.length - 1; y++) for (let x = 1; x < g[0].length - 1; x++)
      if (g[y][x] === 'ȶ' && [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => !SOLID.has(g[y + b][x + a]))) return [x, y];
    return null;
  };
  function fish(stopAt) {
    const s = S();
    travel(TIME.travel);
    pond();
    // every third day, once it has reached them, the galleries' cave fish (a lift stop in floors 21-39)
    const galleries = s.day % 3 === 0 ? checkpoints().filter((f) => f >= 21 && f <= 39 && f !== 30).pop() : null;
    if (galleries) { enterMine(galleries); travel(TIME.travel * 2); }
    const spot = galleries ? caveSpot() : null;
    while (s.energy >= COST.cast + stopAt && !late()) {
      if (spot) use('mine', ...spot, 'rod');
      else if (s.day % 2) use('wilds', 15, 10, 'rod');
      else {   // v160: the mere's dock every other day; v161: bait from Garrow's counter while it is open
        if ((s.bag.bait || 0) < 5 && boathouseOpen(s) && s.gold > 500) track('bait', () => buyBoathouse(0));
        use('mere', 17, 13, 'rod');
      }
      const f = G.fishing; if (!f) break;
      f.t = 0; runUpdaters(0.001);                 // the bite
      if (!G.fishing) break;
      act();                                       // start reeling (trash comes in at once)
      // v41: the bot plays the real catch bar like a player who reacts every REACT seconds (slower with a lower
      // --fish-skill): it holds Use while its bar's middle is below the fish (or the treasure, when the fish is safe).
      if (G.fishing?.phase === 'reel') {
        const react = REACT / FISH_SKILL;
        for (let t = 0, next = 0; G.fishing && t < 60; t += 1 / 30) {
          if (t >= next) {
            const g = G.fishing, mid = g.bar.y + g.bar.h / 2, chase = g.treasure && !g.treasure.got && g.prog > 0.6 ? g.treasure.y : g.fy;
            G.useHeld = mid < chase; next = t + react * (0.5 + Math.random());
          }
          stepReel(1 / 30);
        }
        G.useHeld = false;
        if (G.fishing) finishReel(false);
      }
      spend(TIME.cast);
    }
    if (galleries) leaveMine();
  }

  // Mines until the next purchase has its materials or energy runs out. Every rock gives stone.
  const oreNeeds = () => { const n = missingMats(); delete n.wood; for (const k of Object.keys(LOOT_ITEMS)) delete n[k]; return n; };   // 85b: loot is hunted, not mined
  // v44: the quarry's rocks are nearer than the Hollow (v238: once the bridge is mended; no gold there now): break the ones holding a needed ore first.
  function quarry(need) {
    const s = S(), want = { c: 'copper', i: 'iron' };
    if (!bridgeOpen(s)) return;   // v238: the bridge waits for the workroom
    const rocks = Object.entries(s.quarryRocks || {}).filter(([, r]) => need[want[r.t]]);
    if (!rocks.length) return;
    travel(TIME.travel * 2);
    for (const [k] of rocks) { const [x, y] = k.split(',').map(Number); while (s.quarryRocks[k] && s.energy >= 2 && !late()) { hitQuarryRock(x, y); settle('you'); spend(TIME.rock); } }
  }

  function mine() {
    const s = S();
    quarry(oreNeeds());
    enterMine(Math.max(...checkpoints())); travel(TIME.travel * 2);
    let need = oreNeeds();
    while (Object.keys(need).length && s.energy >= 2 && !late()) {
      for (const c of Object.values(MINE.chests)) { openChest(c.x, c.y); spend(TIME.chore); }   // v37: treasure chests (v380: every one on the floor)
      if (MINE.busy || MINE.special === 'guardian') for (const m of [...slimes]) {   // roadmap 85h: a busy floor's ladder waits for its last creature; 120b: so does a guardian's lair
        if (m.bs || m.ph) { surface(m); spend(TIME.rock); }
        while (slimes.includes(m) && !late()) { hitMonster(m, damageOf()); spend(TIME.rock); }
      }
      bombFloor();
      // v366 (roadmap 120a): only rocks it can walk to; a sealed pocket of ore opens when it breaks the cracked wall
      const grid = MAPS.mine.grid, reach = distances(grid, 2, 1), side = (x, y) => [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => [x + a, y + b]);
      const free = (x, y) => side(x, y).some(([a, b]) => reach[b]?.[a] >= 0 && !SOLID.has(grid[b][a]));   // somewhere to stand
      const rocks = Object.keys(MINE.rocks).map((k) => k.split(',').map(Number)).filter(([x, y]) => free(x, y));
      const ore = rocks.filter(([x, y]) => (grid[y][x] === 'i' && need.iron) || (grid[y][x] === 'c' && need.copper));
      const pocket = Object.keys(MINE.cracks || {}).map((k) => k.split(',').map(Number))
        .find(([x, y]) => free(x, y) && side(x, y).some(([a, b]) => grid[b]?.[a] && !SOLID.has(grid[b][a]) && reach[b][a] < 0 || (MINE.rocks[`${a},${b}`] && reach[b][a] < 0)));
      if (!ore.length && (need.iron || need.copper) && pocket) {
        const [x, y] = pocket;
        for (let hits = 0; MINE.cracks[`${x},${y}`] && s.energy >= 2 && hits < 8; hits++) { if (!use('mine', x, y, 'pick')) break; spend(TIME.rock); }
        if (MINE.cracks[`${x},${y}`]) break;   // could not open it: stop for today
        continue;
      }
      // v380 (roadmap 121d): the bot picks a ladder as a player would: a busy floor when one is offered (it fights, and
      // a chest waits at the end), else a plain one; the floor types it cannot play (keys, runes, races) it passes by
      const pickExit = () => (MINE.exits || []).map((e) => e.type).sort((a, b) => ['clear', 'plain'].indexOf(b) - ['clear', 'plain'].indexOf(a)).find((t) => t === 'clear' || t === 'plain') || null;
      if (grid.flat().includes('L') && (!ore.length || (need.iron && MINE.floor < 6))) { enterMine(MINE.floor + 1, MINE.zone, pickExit()); travel(TIME.travel); continue; }
      const pickFrom = ore.length ? ore : rocks;
      if (!pickFrom.length) break;
      const [x, y] = pickFrom[Math.floor(Math.random() * pickFrom.length)];
      while (MINE.rocks[`${x},${y}`] && s.energy >= 2) { if (!use('mine', x, y, 'pick')) break; spend(TIME.rock); }
      need = oreNeeds();
    }
    leaveMine();
    return !Object.keys(need).length;
  }

  // Roadmap 83c: what the pond's ask still lacks. Gel has no source but slimes, and the bot never fought, so a pond
  // that asked for 20 gel stayed at 5 fish for good. Now it clears the Hollow's first floors, a hit a swing, until it
  // has the gel (combat takes no energy; each swing costs a rock's time).
  const pondShort = () => { const s = S(), a = s.pond?.ask || {}; return Object.fromEntries(Object.entries(a).map(([k, n]) => [k, n - (s.bag[k] || 0)]).filter(([, n]) => n > 0)); };
  // Roadmap 85b: monster loot the next goal needs (leatherwing for the lightning rod) comes the same way: the bot
  // clears the shallowest Hollow floors where a kind that drops it lives (going down to them first, a travel's time a
  // floor, as its mining trips do).
  const lootNeeds = () => {
    const m = missingMats(), out = Object.fromEntries(Object.entries(m).filter(([k]) => k in LOOT_ITEMS));
    if (pondShort().gel) out.gel = pondShort().gel;
    return out;
  };
  // v345: only kinds that live in the Hollow (the Duskmarch's used to count as floor 1, so the bot hunted their
  // gloommotes and cloth on a floor where nothing drops them).
  const lootFloors = (item) => Object.keys(MONSTERS).filter((k) => livesIn(k, 'hollow') && (LOOT[k] || []).some(([it]) => it === item))
    .map((k) => Math.max(1, MONSTERS[k].from));
  function slimeHunt() {
    const item = Object.keys(lootNeeds())[0], fs = item && lootFloors(item);
    if (!fs?.length || late()) return;
    const lo = Math.min(...fs), deepest = S().mineDeepest || 0, span = Math.max(1, Math.min(5, deepest - lo + 1));
    travel(TIME.travel * (2 + Math.max(0, lo - deepest)));
    for (let i = 0; lootNeeds()[item] && !late() && i < 40; i++) {
      enterMine(lo + (i % span));
      for (const m of [...slimes]) {
        if (m.bs || m.ph) { surface(m); spend(TIME.rock); }   // 85d1: waits for a burrower to come up; 85f: a phaser to turn solid
        while (slimes.includes(m) && !late()) { hitMonster(m, damageOf()); spend(TIME.rock); }
      }
    }
    leaveMine();
  }

  // v37: a bomb from a chest goes where it breaks the most rocks; the bot stands at the ladder up meanwhile.
  function bombFloor() {
    const s = S(), kind = ['greatbomb', 'blastbomb', 'emberbomb'].find((k) => s.kit[k] > 0);
    if (!kind) return;
    const grid = MAPS.mine.grid, open = [];
    for (let y = 1; y < 15; y++) for (let x = 1; x < 23; x++) if (grid[y][x] === 'f' && Math.hypot(x - 2, y - 1) > 6) open.push([x, y]);
    const near = ([x, y]) => Object.keys(MINE.rocks).filter((k) => { const [a, b] = k.split(',').map(Number); return Math.hypot(a - x, b - y) <= 2; }).length;
    const best = open.sort((a, b) => near(b) - near(a))[0];
    if (!best || near(best) < 4) return;
    const sel = s.kitSel; s.kitSel = kind;
    placePlayer('mine', 2, 1, 'down');
    if (throwBomb(...best)) { bombs.forEach((b) => { b.t = 0; }); runUpdaters(0.001); spend(TIME.chore); }
    s.kitSel = sel;
  }

  // v37: Bram cracks geodes for 25g once there is gold to spare; what is inside ships or goes to purchases.
  function geodes() {
    const s = S();
    if (s.gold < 500 || !GEODES.some((k) => s.bag[k] > 0) || !goShop('smithy')) return;
    for (const k of GEODES) while (s.bag[k] > 0 && track('geodes', () => crackGeode(k)));
    spend(TIME.chore);
  }

  // v61: special orders. The bot takes an offered order when its bag already holds a third of what it asks, keeps
  // those items back from shipping, and hands them in whenever it is at the board.
  function orders() {
    const s = S();
    if (!ordersOpen()) return false;
    if (!s.orders.active) {
      const k = s.orders.offer.find((key) => orderItems(key).reduce((a, it) => a + s.bag[it], 0) * 3 >= ORDERS[key].n);
      if (!k) return false;
      takeOrder(k);
    }
    const items = orderItems(s.orders.active.key);
    for (const it of items) if (s.orders.active) track('orders', () => handIn(it));
    return items.length > 0;
  }
  // v62: Sable's challenges, the same way (they pay moonstones, which the bot keeps; it buys nothing with them).
  const bagOf = (items) => items.reduce((a, it) => a + S().bag[it], 0);
  function challenges() {
    const s = S(), c = s.challenge;
    if (!sableHere() || !openToday('tavern') || s.time >= SHOPS.tavern.close) return;
    if (!c.active) { const k = c.offer.find((key) => bagOf(challengeItems(key)) * 3 >= CHALLENGES[key].n); if (!k) return; takeChallenge(k); }
    if (!challengeItems(c.active.key).length) return;
    toTown();
    for (const it of challengeItems(c.active.key)) if (c.active) handInChallenge(it);
    while (c.gems >= 2 && buyMoon('booster3'));   // moonstones become heirloom boosters for the field
  }
  function village() {
    const s = S(), f = festivalToday(), ready = s.quests.filter(canDeliver);
    const contest = f && ((f.kind === 'contest' && contestItems(f).length) || (f.kind === 'grange' && grangeItems().length)) && !s.festivals[`${f.key}-${today().year}`];
    const canOrder = ordersOpen() && (s.orders.active ? orderItems(s.orders.active.key).length : s.orders.offer.some((key) => orderItems(key).reduce((a, it) => a + s.bag[it], 0) * 3 >= ORDERS[key].n));
    if (!ready.length && !contest && !canOrder) return;
    travel(TIME.travel * 2);
    ready.forEach((q) => track('quests', () => deliver(q.id)));
    if (canOrder) orders();
    while (s.bag.prizeticket > 0 && pullPrize());   // v69: tickets at the machine, then every box opened
    while (s.bag.mysterybox > 0 && openBox());
    if (contest) {
      if (s.time < 9 * 60) s.time = 9 * 60;
      if (festivalOpen()) {
        if (f.kind === 'grange') {   // v59: the most valuable thing of each kind first, then the most valuable left
          const byValue = grangeItems().sort((a, b) => ITEMS[b].sell - ITEMS[a].sell), seen = new Set(), pick = [];
          for (const k of byValue) if (!seen.has(grangeKind(k))) { seen.add(grangeKind(k)); pick.push(k); }
          for (const k of byValue) if (!pick.includes(k)) pick.push(k);
          track('contests', () => judgeGrange(pick.slice(0, f.grange.slots)));
          const best = showable().sort((a, b) => showScore(b.a) - showScore(a.a))[0];   // 146: and its best animal in the livestock class
          if (best) track('contests', () => enterShow(best.home, best.i));
        } else {
          const best = contestItems(f).sort((a, b) => ITEMS[b].sell - ITEMS[a].sell)[0];
          track('contests', () => enterContest(best));
        }
      }
    }
  }

  // v60: the town hall's old wing. Bundle items are kept back from shipping and given on a walk to the hall while it
  // is open; materials only when the next purchase can spare them. Vault bundles are paid from spare gold.
  function restoreTrip() {
    const s = S(), goalNeeds = GOAL[nextGoal()]?.needs?.() || {};
    if (s.time >= HALL.close) return;
    // Roadmap 83b: wood and stone a bundle asks for are bought from Bram when the gold is spare (as for the vault), since the
    // next purchase keeps eating the wood the bot chops and the workroom, and with it the quarry bridge, never finished.
    for (const key of Object.keys(BUNDLES)) {
      if (bundleDone(key)) continue;
      for (const [k, n] of Object.entries(stillNeeds(key))) {
        const short = n - ((s.bag[k] || 0) - (goalNeeds[k] || 0)), cost = (MATERIAL_COST[k] || 0) * short;
        if (short > 0 && cost && s.gold > cost * 4 + (GOAL[nextGoal()]?.cost?.() || 0) && goShop('carpenter')) track('materials', () => buyMaterial(k, short));
      }
    }
    const gifts = [];
    for (const key of Object.keys(BUNDLES)) {
      if (bundleDone(key)) continue;
      for (const [k, n] of Object.entries(stillNeeds(key))) if ((s.bag[k] || 0) - (ITEMS[k]?.material ? goalNeeds[k] || 0 : 0) >= (ITEMS[k]?.material ? n : 1)) gifts.push([key, k]);
    }
    const vault = Object.values(BUNDLES).filter((b) => b.gold && !bundleDone(b.key) && s.gold > b.gold * 4 + (GOAL[nextGoal()]?.cost?.() || 0));
    if (!gifts.length && !vault.length) return;
    toTown();
    if (s.time < HALL.open) s.time = HALL.open;
    for (const [key, k] of gifts) track('restoration', () => donate(key, k));
    for (const b of vault) track('restoration', () => payVault(b.key));
  }

  function reserves() {
    const s = S(), out = {};
    if (s.orders.active) for (const it of orderItems(s.orders.active.key)) out[it] = s.bag[it];   // v61: kept for the order
    if (s.challenge.active) for (const it of challengeItems(s.challenge.active.key)) out[it] = s.bag[it];   // v62: and for Sable
    for (const key of Object.keys(BUNDLES)) if (!bundleDone(key)) for (const [k, n] of Object.entries(stillNeeds(key))) if (!ITEMS[k]?.material) out[k] = Math.max(out[k] || 0, n);
    s.quests.forEach((q) => { out[q.item] = (out[q.item] || 0) + q.n; });
    for (const [k, n] of Object.entries(GOAL[nextGoal()]?.needs?.() || {})) if (k in CROPS) out[k] = (out[k] || 0) + n;
    for (const k of GEODES) if (s.bag[k]) out[k] = s.bag[k];   // v46: kept for the smithy's morning trip
    for (const [k, n] of Object.entries(s.pond?.ask || {})) out[k] = Math.max(out[k] || 0, n);   // roadmap 83c: kept for the pond
    for (const [k, n] of Object.entries(GOAL[nextGoal()]?.needs?.() || {})) if (k in LOOT_ITEMS) out[k] = Math.max(out[k] || 0, n);   // 85b: kept for the goal
    for (const [k, n] of Object.entries(nextWeaponTier(s.weapon)?.needs || {})) out[k] = Math.max(out[k] || 0, n);   // v282: kept for its weapon's next tier
    if (s.bag.friedegg) out.friedegg = s.bag.friedegg;   // pan eggs are kept to eat, not shipped   // crops the next purchase needs (the helper hut's gleamfruit)
    const n = nextFestival();
    if (n && n.inDays <= 7 && n.f.kind === 'contest') {
      const items = Object.keys(s.bag).filter((k) => s.bag[k] > 0 && contestItemsFor(n.f, k)).sort((a, b) => ITEMS[b].sell - ITEMS[a].sell);
      if (items[0]) out[items[0]] = (out[items[0]] || 0) + 1;
    }
    return out;
  }
  const contestItemsFor = (f, k) => (f.accepts === 'fish' ? k in FISH : f.accepts === 'crop' ? k in CROPS : k in CROPS || k in FORAGE);

  function shipAll(reserved) {
    const s = S(), held = {};
    for (const [k, n] of Object.entries(reserved)) { held[k] = Math.min(n, s.bag[k]); s.bag[k] -= held[k]; }
    for (const [k, n] of Object.entries(s.bag)) {
      if (!n || ITEMS[k].material) continue;
      const src = ITEMS[k].dish ? 'cooking' : k.startsWith('roe_') ? 'fish pond' : k.startsWith('aged_') ? 'artisan goods' : k in CROPS ? 'crops' : k in FORAGE ? 'forage' : k in FRUIT ? 'fruit' : k in WEATHER_ITEMS ? 'storm cells' : k in LOOT_ITEMS ? 'monster loot' : k in FISH ? 'fish' : k in PRODUCTS ? 'animal products' : k in ARTISAN ? 'artisan goods' : 'mining';
      add(log.income, src, valueOf(k));
    }
    ship();
    for (const [k, n] of Object.entries(held)) s.bag[k] += n;
  }

  // -- the day loop --
  for (let day = 1; day <= DAYS; day++) {
    const s = S();
    const spent0 = Object.values(log.spend).reduce((a, x) => a + x, 0);
    for (let p = pending(); p; p = pending()) choose(p.skill, PICKS[p.skill][p.level === 5 ? 0 : 1]);
    travel(TIME.travel); bless();   // v110: the wishing stone's blessing on the way out, every morning
    animals();
    pet();
    orchard();
    let reserved = reserves();
    machines(reserved);
    purchases(today().season === 'Winter' ? 0 : 150);
    decorate();
    geodes();   // v46: the smithy shuts at 16:00, so geodes go on the morning trip
    stockSeeds();
    stockForWinter();
    placeKit();
    farm('farm', false);
    if (greenhouseBuilt()) { travel(TIME.travel); farm('greenhouse', false); }
    tendPots();
    village();
    restoreTrip();
    challenges();
    reserved = reserves();
    forage();
    layoutChores();
    getCoal(); getMaterials();
    if (missingMats().wood && !late()) chopWood();
    // Cloth is woven from 5 fiber, so a cloth shortfall is a fiber shortfall too.
    const needFiber = () => missingMats().fiber || (missingMats().cloth || 0) * 5 > (s.bag.fiber || 0);
    if (needFiber() && !late()) {   // fiber: weeds on the farm, then the Wilds' weeds
      for (const [k, d] of Object.entries(s.debris || {})) if (d.kind === 'weeds') clear('farm', ...k.split(',').map(Number));
      if (needFiber() && s.wildWeeds.length) { travel(TIME.travel); for (const w of [...s.wildWeeds]) { cutWildWeed(w.x, w.y); spend(TIME.tile); } }
    }
    plantCones();
    if (Object.keys(missingMats()).filter((k) => !['wood', 'fiber', 'cloth'].includes(k) && !(k in CROPS) && !(k in LOOT_ITEMS)).length && !late()) mine();   // saving up for something that needs ore: mine first (not for fiber, cloth or a crop)
    slimeHunt();   // roadmap 83c: gel for the pond; 85b: monster loot for the next goal
    if (!late()) farm('farm', true);
    if (!late() && greenhouseBuilt()) farm('greenhouse', true);
    // v35: with a kitchen, eggs become pan eggs (50 energy each) eaten when energy runs low, for more fishing.
    if (kitchen()) { while (s.bag.egg > 2 && (s.bag.friedegg || 0) < 3 && cook('friedegg')); while (s.energy < 40 && s.bag.friedegg > 0 && eat('friedegg')); }
    // v300: then raw food, as a Stardew player eats a carrot or a handful of forage to keep going: the spare item that
    // gives the most energy per gold it would sell for, only while that is 1.5g an energy or less (a melon is shipped).
    const rawSnack = () => Object.keys(RAW_FOOD).filter((k) => (s.bag[k] || 0) > (reserves()[k] || 0) && ITEMS[k].sell / RAW_FOOD[k] <= 1.5)
      .sort((a, b) => ITEMS[a].sell / RAW_FOOD[a] - ITEMS[b].sell / RAW_FOOD[b])[0];
    for (let k = rawSnack(); s.energy < 40 && k && eat(k); k = rawSnack());
    if (!late()) fish(0);
    machines(reserved);
    // The mill doubles wheat (flour 50g against wheat 25g); beets are worth more whole, so they are sold.
    if (s.built.mill === true) { millCollect(); if (s.bag.wheat > (reserves().wheat || 0)) millIn('wheat', s.bag.wheat - (reserves().wheat || 0)); spend(TIME.chore); }
    // The fish pond (v31): stock it with the best fish caught today, collect roe, bring what it asks for.
    if (s.built.pond === true) {
      // Roadmap 83d: the most valuable fish the bot catches regularly (3 or more so far), never a legendary, and it waits
      // until it holds one. It stocked the best fish in its bag that day, so pond income rode on a lucky 900g catch.
      // A regular fish worth twice the pond's empties it and restocks, as a player would once better fish come in.
      const best = Object.keys(FISH).filter((k) => s.bag[k] > 0 && !FISH[k].legendary && (s.fishLog[k] || 0) >= 3).sort((a, b) => FISH[b].sell - FISH[a].sell)[0];
      if (best && s.pond.fish && FISH[best].sell >= 2 * FISH[s.pond.fish].sell) { collectRoe(); while (s.pond.fish) takeFish(); }
      if (best && !s.pond.fish) stockPond(best);
      collectRoe(); if (canGive()) giveAsk();
      spend(TIME.chore);
    }
    if (s.built.helperhut === true) collectHut();
    if (s.cave.open) { chooseCave('bats'); collectCave(); }
    for (const k of Object.keys(BOOKS)) while (S().bag[k] > 0 && readBook(k));   // v40: books are read; power books already known are sold
    while (S().mail.length) readLetter();   // v48: letters, and what they enclose
    shipAll(reserves());
    const energyLeft = s.energy;
    sleep(false);
    G.paused = false;
    const spentToday = Object.values(log.spend).reduce((a, x) => a + x, 0) - spent0;
    log.days.push({ day, gold: s.gold, spent: spentToday, energyLeft });
  }
  log.endGold = S().gold;
  log.skills = Object.fromEntries(Object.keys(SKILLS).map((k) => [k, skillLevel(k)]));
  log.deepest = S().mineDeepest;
  log.tiles = Object.keys(S().soil).length;
  log.goalsLeft = goals.length;
  { const k = nextGoal(); log.next = k ? { goal: k, cost: GOAL[k].cost() || 0 } : null; }
  return log;
}

// ---- Run and summarise ----
const runs = Array.from({ length: RUNS }, (_, i) => simulate(1000 + i * 7919));

const totalIncome = (log) => Object.values(log.income).reduce((a, x) => a + x, 0);
const sources = Object.keys(Object.assign({}, ...runs.map((r) => r.income)))
  .map((name) => ({ name, total: avg(runs.map((r) => r.income[name] || 0)) }))
  .sort((a, b) => b.total - a.total);
const allIncome = avg(runs.map(totalIncome));
sources.forEach((s) => { s.share = allIncome ? s.total / allIncome : 0; });
const sinks = Object.keys(Object.assign({}, ...runs.map((r) => r.spend)))
  .map((name) => ({ name, total: avg(runs.map((r) => r.spend[name] || 0)) })).sort((a, b) => b.total - a.total);

// Income per season: shipping that night plus quest and contest gold, from the daily log.
const seasons = [];
for (let start = 1; start <= DAYS; start += 28) {
  const end = Math.min(DAYS, start + 27), p = dateParts(start);
  const per = runs.map((r) => {
    const ds = r.days.filter((d) => d.day >= start && d.day <= end);
    const before = r.days.find((d) => d.day === start - 1)?.gold ?? 300;
    const last = ds[ds.length - 1].gold;
    const spent = ds.reduce((a, d) => a + d.spent, 0);
    return { income: (last - before + spent) / ds.length, spent: spent / ds.length, gold: last };
  });
  seasons.push({ season: p.season, year: p.year, incomePerDay: avg(per.map((x) => x.income)), spendPerDay: avg(per.map((x) => x.spent)), gold: avg(per.map((x) => x.gold)) });
}

const timeline = [];
for (const r of runs) r.purchases.forEach((p, i) => { (timeline[i] ??= { goal: p.goal, days: [] }).days.push(p.day); });
const doneDays = runs.map((r) => r.goalsDone).filter((d) => d !== null);

const R = {
  strategy: STRATEGY, days: DAYS, runs: RUNS, fishSkill: FISH_SKILL,
  sources, sinks, seasons,
  endGold: avg(runs.map((r) => r.endGold)),
  goalsDone: doneDays.length === runs.length ? median(doneDays) : null,
  goalsLeft: avg(runs.map((r) => r.goalsLeft)),
  next: runs.map((r) => r.next).filter(Boolean).sort((a, b) => a.cost - b.cost)[0] || null,   // the nearest thing any run was saving for
  skipped: [...new Set(runs.flatMap((r) => r.skipped.map((x) => x.goal)))],
  skippedAvg: avg(runs.map((r) => r.skipped.length)),
  energyLimited: avg(runs.map((r) => r.days.filter((d) => d.energyLeft < 3).length / r.days.length)),
  skills: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, avg(runs.map((r) => r.skills[k]))])),
  deepest: avg(runs.map((r) => r.deepest)),
  tiles: avg(runs.map((r) => r.tiles)),
  timeline: timeline.map((t) => ({ goal: t.goal, median: median(t.days), min: Math.min(...t.days), max: Math.max(...t.days), runs: t.days.length })),
};
const warnings = CHECKS.map(([name, fn]) => [name, fn(R)]);
R.warnings = Object.fromEntries(warnings.map(([name, w]) => [name, w]));

// ---- Before/after against a saved run (--compare base.json) ----
let base = null;
if (COMPARE && existsSync(COMPARE)) { try { base = JSON.parse(readFileSync(COMPARE, 'utf8')); } catch { base = null; } }
// A base made by an older simulator has no warnings recorded: nothing can be called new.
const newWarnings = base?.warnings ? warnings.filter(([name, w]) => w && !base.warnings[name]) : [];
const fixedWarnings = base ? Object.entries(base.warnings || {}).filter(([name, w]) => w && !R.warnings[name]) : [];
function compareLines() {
  if (!COMPARE) return [];
  if (!base) return ['## Compared with the base branch', '', `No base run to compare (${COMPARE} missing or unreadable). Showing this branch only.`, ''];
  const delta = (a, b) => { const d = b - a; return `${d >= 0 ? '+' : ''}${fmt(d)}${a ? ` (${d >= 0 ? '+' : ''}${Math.round((d / a) * 100)}%)` : ''}`; };
  const row = (label, a, b) => `| ${label} | ${fmt(a)} | ${fmt(b)} | ${delta(a, b)} |`;
  const share = (list, name) => (list.find((x) => x.name === name) || { total: 0 }).total;
  const names = [...new Set([...base.sources.map((x) => x.name), ...R.sources.map((x) => x.name)])];
  const sinkNames = [...new Set([...base.sinks.map((x) => x.name), ...R.sinks.map((x) => x.name)])];
  return [
    '## Compared with the base branch', '',
    !base.warnings ? 'The base run has no warning data (older simulator), so the gate is skipped this time.'
      : newWarnings.length ? `**New warnings:** ${newWarnings.map(([n]) => n).join('; ')}.` : 'No new warnings.',
    fixedWarnings.length ? `Fixed: ${fixedWarnings.map(([n]) => n).join('; ')}.` : '', '',
    '| Measure | Base | This branch | Change |', '|---|---|---|---|',
    row('Gold at end', base.endGold, R.endGold),
    ...R.seasons.map((sn, i) => (base.seasons[i] ? row(`${sn.season} Y${sn.year} earned/day`, base.seasons[i].incomePerDay, sn.incomePerDay) : null)).filter(Boolean),
    ...names.map((n) => row(`Income: ${n}`, share(base.sources, n), share(R.sources, n))),
    ...sinkNames.map((n) => row(`Spent: ${n}`, share(base.sinks, n), share(R.sinks, n))),
    `| Shopping list done | ${base.goalsDone ?? 'not done'} | ${R.goalsDone ?? 'not done'} | |`, '',
  ];
}

const lines = [
  '# Hollowmere balance report', '',
  `Strategy **${STRATEGY}**${LAYOUT !== 'open' ? `, layout **${LAYOUT}**` : ''}, ${DAYS} days, ${RUNS} runs, fish skill ${FISH_SKILL}. Generated by \`tools/balance.mjs\` from the current data files.`, '',
  ...compareLines(),
  '## Checks', '',
  ...warnings.map(([name, w]) => `- ${w ? 'WARN' : 'ok'}: ${name}${w ? `. ${w}` : ''}`), '',
  '## Gold by season (average per day)', '',
  '| Season | Earned | Spent | Gold at end |', '|---|---|---|---|',
  ...seasons.map((s) => `| ${s.season} Y${s.year} | ${fmt(s.incomePerDay)} | ${fmt(s.spendPerDay)} | ${fmt(s.gold)} |`), '',
  '## Where gold comes from (whole run)', '',
  '| Source | Total | Share |', '|---|---|---|',
  ...sources.map((s) => `| ${s.name} | ${fmt(s.total)} | ${pct(s.share)} |`), '',
  '## Where gold goes', '',
  '| Sink | Total |', '|---|---|',
  ...sinks.map((s) => `| ${s.name} | ${fmt(s.total)} |`), '',
  '## When things get bought', '',
  `Shopping list: ${STRATEGIES[STRATEGY].length} items. ${R.goalsDone ? `All bought by day ${R.goalsDone} (${dayName(R.goalsDone)}, median).` : `Not finished in ${DAYS} days; ${R.goalsLeft.toFixed(1)} items left on average.`}${R.skippedAvg ? ` Skipped for lack of farm space: ${R.skippedAvg.toFixed(1)} on average (${R.skipped.join(', ')}).` : ''}`, '',
  '| # | Purchase | Median day | Range | Runs |', '|---|---|---|---|---|',
  ...R.timeline.map((t, i) => `| ${i + 1} | ${t.goal} | ${dayName(t.median)} | ${t.min} to ${t.max} | ${t.runs}/${RUNS} |`), '',
  '## End state', '',
  `- Gold: ${fmt(R.endGold)}. Tilled tiles: ${Math.round(R.tiles)}. Deepest mine floor: ${R.deepest.toFixed(1)}.`,
  `- Days ending out of energy: ${pct(R.energyLimited)}.`,
  `- Skill levels: ${Object.entries(R.skills).map(([k, v]) => `${SKILLS[k].name} ${v.toFixed(1)}`).join(', ')}.`, '',
  '## Bot assumptions', '',
  '- Teleports between tiles but pays game time per action; never hurt in the mine; ignores gifts and friendship rewards.',
  '- Plants the best profit-per-day crop that can still ripen this season, waters what sprinklers miss, expands the field while energy and gold allow.',
  '- Forages every day, delivers quests it can fill, enters every contest with its most valuable eligible item.',
  '- Spends leftover energy mining when the next purchase needs materials, otherwise fishing.',
  '- Fishing success: zone width and difficulty based, scaled by --fish-skill.',
  '- Shops in town: buys on the days a shop opens and before it shuts (fitting the walk around its morning), one walk to town a day (none for the carpentry: it phones Bram); stocks seeds in the morning, double before the store shuts. Never faints, so never pays the clinic; skips the tavern and the tonic. Reads its mail each evening.', '',
];
const md = lines.join('\n');
if (OUT) writeFileSync(OUT, md); else console.log(md);
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(R, null, 2));
if (OUT) console.log(`Wrote ${OUT}. ${warnings.filter(([, w]) => w).length} warning(s).`);
if (CHECK && warnings.some(([, w]) => w)) process.exit(1);
if (GATE && newWarnings.length) { console.error(`Balance gate: ${newWarnings.length} new warning(s): ${newWarnings.map(([n]) => n).join('; ')}`); process.exit(1); }
