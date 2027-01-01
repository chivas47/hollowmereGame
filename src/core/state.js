// The saved game. Add new fields to newState(); merge() fills them in for old saves.
import { SIGHTS, TRAIL } from '../data/sights.js';
import { G } from './game.js';
import { GUIDE_VERSION } from '../data/guide.js';
import { TIPS, TIPS_GEN } from '../data/tips.js';
import { farmStage, catchUp } from './stage.js';
import { T, START, MAXW, SLOTS } from './constants.js';
import { saveKey, morningKey, currentSlot, setSlot, savedFarm, playedElsewhere } from './slots.js';
import { copiesOf, readCopy, keepCopy, writeSafely } from './copies.js';
import { notify, emit } from './events.js';
import { CROPS } from '../data/crops.js';
import { ITEMS } from '../data/items.js';
import { NPCS } from '../data/npcs.js';
import { MAPS } from '../data/maps.js';
import { checkSaved } from './registry.js';
import { cleanTalks, cleanSaid } from '../data/conversations.js';
import { GEAR_BASES, GEAR_SLOTS, SLOT_KIND } from '../data/gear.js';
import { RARITY_AFFIXES } from '../data/affixes.js';
import { ATTRIBUTES } from '../data/attributes.js';

// v398 (roadmap 128a): a new farm's gear: the old blade in the main hand.
const piece0 = (base) => ({ base, rarity: 'common', level: 1, affixes: [] });
export function freshGear() {
  return { items: { oldblade: piece0('oldblade') }, worn: { ...Object.fromEntries(GEAR_SLOTS.map((s) => [s, null])), mainHand: 'oldblade' }, lost: [] };   // v401: lost, pieces waiting at the lost and found
}
// A saved gear record made sound: unknown bases and broken pieces dropped, each slot holding a piece that fits it,
// one piece per slot, never an off hand beside a two-handed weapon, and always a weapon in the main hand.
export function checkGear(g) {
  const items = {};
  // v401: a rarity it knows, affixes on attributes and ops that exist with a number
  const sound = (p) => ({ base: p.base, rarity: RARITY_AFFIXES[p.rarity] !== undefined ? p.rarity : 'common', level: Number.isFinite(p.level) ? p.level : 1,
    affixes: Array.isArray(p.affixes) ? p.affixes.filter((a) => a && ATTRIBUTES[a.attr] && (a.op === undefined || ['flat', 'addPct', 'mulPct'].includes(a.op)) && Number.isFinite(a.value)).map((a) => ({ ...a })) : [] });
  for (const [uid, p] of Object.entries(g?.items || {})) {
    if (!p || !GEAR_BASES[p.base]) continue;
    items[uid] = sound(p);
  }
  const lost = (Array.isArray(g?.lost) ? g.lost : []).filter((p) => p && GEAR_BASES[p.base]).map(sound);
  const worn = {}, used = new Set();
  for (const s of GEAR_SLOTS) {
    const u = g?.worn?.[s], b = GEAR_BASES[items[u]?.base];
    worn[s] = b && b.kind === SLOT_KIND[s] && !used.has(u) ? u : null;
    if (worn[s]) used.add(u);
  }
  if (!worn.mainHand) { if (!items.oldblade) items.oldblade = piece0('oldblade'); worn.mainHand = Object.keys(items).find((u) => GEAR_BASES[items[u].base].kind === 'weapon' && !used.has(u)) || 'oldblade'; }
  if (GEAR_BASES[items[worn.mainHand].base].hands === 2) worn.offHand = null;
  return { items, worn, lost };
}
import { HOTBAR, SLOT_COUNT, ITEM_SLOTS } from '../data/hotbar.js';
import { PLACEABLES } from '../data/crafting.js';
import { SKILLS } from '../data/skills.js';
import { DEFAULT_PROFILE } from '../data/profile.js';
import { PARTNER } from '../data/partner.js';
import { BARE } from '../data/clothing.js';
import { LAYOUTS } from '../data/layouts.js';
import { cleanStory } from '../data/stories.js';   // 244
import { SAVE_VERSION, migrate } from './migrations.js';
import { freshBriar, cleanBriar } from '../data/briarwild.js';   // 203
import { freshDunes, cleanDunes } from '../data/dunes.js';   // 276
import { freshStair, cleanStair } from '../data/sunstair.js';   // 279
import { freshYard, cleanYard } from '../data/mournfield.js';   // 204
import { PIECE_KEYS } from '../data/catacombs.js';   // 97c
import { DIFFICULTIES, DEFAULT_DIFFICULTY } from '../data/difficulty.js';
import { SHADOWS } from '../data/sanity.js';
import { freshIsle, cleanIsle } from '../data/isle.js';   // 271

const STARTING_SEEDS = { turnip: 6, radish: 3 };

export function newState() {
  const sp = MAPS.farm.spawn;
  return {
    v: SAVE_VERSION,   // v118: which upgrades in core/migrations.js this save has had
    day: 1, time: START, gold: 500, energy: 270,
    sanity: { v: 100, sleepless: false, shown: false },   // roadmap 138a (systems/sanity.js)
    water: MAXW, maxw: MAXW,
    map: 'farm', x: sp.x * T + 8, y: sp.y * T + 12, dir: sp.dir, slot: 0,
    seedSel: 'turnip',  // crop the seed slot plants (see systems/seeds.js)
    itemSlots: [null, null, null],   // v300: what the item slots on keys 0, - and = hold (data/hotbar.js)
    seeds: Object.fromEntries(Object.keys(CROPS).map((k) => [k, STARTING_SEEDS[k] || 0])),
    bag: Object.fromEntries(Object.keys(ITEMS).map((k) => [k, 0])),
    bin: 0,
    binItems: {},    // 142: today's shipments, "key|tier" -> { k, t, n, value } (systems/recap.js)
    dayStart: null,  // 142: the morning's counts for the day's recap, { day, gold, fish, slain, skills }
    binLast: null,   // v236: the last stack put in the bin today, { k, t, n, value }; it can come back out until night
    journal: { story: {}, log: [], seen: [], pins: [], track: null, markers: true },   // v114: story steps done, finished quests, places found, map pins, tracked objective (systems/journal.js)
    firstWeek: { arrived: false, done: {}, paid: {}, over: false, guide: { step: 0, off: false, skipped: false, v: GUIDE_VERSION } },   // v122: the arrival scene and the first week's goals (systems/firstweek.js); v308: the guided first day (systems/guide.js)
    tips: [],   // v311: first-time tips already shown (systems/tips.js)
    tipsGen: TIPS_GEN,   // v319 (roadmap 111): the newest tip generation this farm was offered (data/tips.js since, core/stage.js)
    music: { history: [], lastFor: {} },   // v318: recent tracks and each place's last one (systems/musicDirector.js)
    reckoning: { done: 0, points: 0, lamps: 0, pending: false, again: 0, lid: false },   // v128: Bram's reckoning (systems/reckoning.js)
    talks: { asked: {}, wore: { outfit: null, piece: null, since: 0, seen: [] } },   // 134h: your answers and the last outfit seen (systems/conversations.js)
    news: { day: 0, yesterday: {}, today: { museumAt: 0, spouseAt: null, quests: [], skills: [], renos: [], sets: [], placed: [] } },   // v153: what you did, for the neighbours to talk about (systems/news.js)
    valley: { got: {}, carved: [], wins: 0, winDay: 0, seeded: false },   // 143: milestones reached (id -> day), guardians Aurel has carved, festival top prizes (systems/valley.js)
    // v130: the second farmer's energy (systems/partner.js); full each morning. v142: their name and look, where
    // they stood (at: { map, x, y, dir } or null), their hotbar slot, and picked: they have played on this farm.
    partner: { energy: 270, hp: 100, name: PARTNER.name, look: { ...PARTNER.look }, at: null, slot: 0, played: false, picked: false,
      skills: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, 0])), professions: {}, energyBonus: 0, maxEnergy: 270, maxHp: 100, sanity: { v: 100, sleepless: false, shown: false }, seedSel: 'turnip', kitSel: 'sprinkler',
      outfit: { ...BARE }, outfits: [], seasonOutfits: {} },   // 447: what they wear, from the wardrobe you share   // 442: what their seed and kit slots hold; 138e: their own sanity (systems/sanity.js); v332 (roadmap 116a): their own skills (systems/partner.js OWN_STATS)
    hints: true,        // v101: the stuck-tool tip and the morning report's tip (systems/hints.js)
    sights: { seen: [], trail: 0, find: 0 },   // 205: the town's sights read, how far along Pip's papers, the day of the last find (systems/sights.js)
    traditions: { blessed: 0, floated: [] },   // v110: the day the wishing stone was last touched, the years a lantern was floated
    status: { player: [] },   // v396 (roadmap 126): the player's active statuses, plain records (systems/status)
    shortcuts: {},      // v106: shortcuts cut open, by id (systems/shortcuts.js)
    qbag: {},           // item -> [fine, prime, heirloom] counts within bag (see systems/quality.js)
    soil: {},           // farm: "x,y" -> { w: watered, crop: { type, age, dead } | null }
    greenSoil: {},      // greenhouse beds, same shape
    lostFound: {},      // v71: item -> [plain, fine, prime, heirloom] left by chests taken up (systems/storage.js)
    theatre: { day: 0, seen: {} }, arcade: { best: {}, prized: [] },   // v70: last film day, neighbours' week seen; cabinet best scores, prizes won
    market: { day: 0, bought: {}, pulls: 0 },   // v69: the cart's sales today, prize machine turns (systems/market.js)
    museum: { donated: [], rewards: [], notes: [], dug: [], spots: {}, spotDay: 0, ach: [] },   // v68: donations, rewards claimed, secret notes, note treasures dug, artifact spots, achievements
    isle: freshIsle(),   // 274: the island's log, statues, court, camp and trail (data/isle.js)
    islandSoil: {}, boatFixed: false, nuts: { have: 0, found: [], crops: [], fish: 0, digDay: 0, digs: [], siteDigs: 0, bridge: false, bought: [], peak: false, peakDeepest: 0, peakNuts: [], summit: false, puzzles: [], chime: 0, stones: [], stonesDay: 0 },   // v66: tide nuts; v67: the peak and puzzles
      // v65: the island farm's soil; Rook's boat repaired
    forage: [], forageDay: 0,
    wildWeeds: [],      // v33: weeds in the Wilds, cut for fiber (systems/forage.js)
    oldTrees: [],       // the same for the layout's loose trees (304)
    boulders: [],       // farm tiles whose layout boulder has become breakable debris, broken or not (systems/clearing.js)
    cutWeeds: {}, cutDay: 0,
    dusk: { key: false, door: false, blade: false, pieces: [], barrowChest: false,   // 97a: the crypt key whole, its door unlocked, the blade taken; 97c: its pieces found, the north tomb's chest
      cata: { sconces: [], levers: false, brazier: false, gallery: false, waves: false, boss: false }, briar: freshBriar(), yard: freshYard() },   // 204: yard: Mournfield's own steps (data/mournfield.js); 203: briar: the Briarwild's steps (data/briarwild.js)   // 97c: each step of the catacombs solved (systems/catacombs.js)   // v303: the Duskmarch's weeds cut today, by map (systems/duskmarch.js)
    sunstair: freshStair(),   // 279: the halls under the Sun Vault (systems/sunstair.js)
    dunes: freshDunes(),   // 276: what is found, solved and laid out for the day in the Dunes (systems/dunes.js)
    fishLog: {},        // fish key -> number caught
    upgrades: { can: 0, hoe: 0, axe: 0, rod: 0, house: 0, pick: 0, pan: 0 },   // tier index per upgrade line
    waterBonus: 0, maxEnergy: 270,                      // derived stats, see systems/upgrades.js
    built: { coop: false, barn: false, greenhouse: false, stable: false, shed: false, mill: false, clocktower: false, pond: false, slimepen: false, helperhut: false, wayhollow: false, wayvillage: false, statue: false },   // false | 'pending' | true
    sites: {},                                          // v30: building -> { x, y } top-left on the farm, when moved or placed (systems/sites.js)
    mill: { in: {}, out: {} },
    pond: { fish: null, n: 0, cap: 3, timer: 0, roe: 0, ask: null },   // v31: the fish pond (systems/ponds.js)
    slimes: { n: 0, trough: 0, balls: 0 },
    hut: {},                                            // v32: item -> harvested by the helpers, waiting in the hut
    cave: { open: false, choice: null, items: {} },     // v32: the farm cave; choice 'bats' or 'logs'
    earned: 0,                                          // v32: gold from everything shipped                            // v31: the slime pen; trough: day it was last filled                          // v30: crop -> waiting to be ground, product -> ready (systems/mill.js)
    chickens: [],                                       // coop animals: { kind, name, pet: day last petted, love, days } (systems/livestock.js)
    eggs: 0,                                            // before v28: eggs waiting in the coop (moved into coopGoods on load)
    coopGoods: {},                                      // v28: item -> how many wait in the coop
    goodsTier: {},                                      // v28: item -> [plain, fine, prime, heirloom] of what waits in the coop and barn
    levels: { coop: 0, barn: 0 }, levelUp: { coop: false, barn: false },   // v28: big and deluxe coop and barn; levelUp: Bram builds it tonight
    ranch: { pail: false, shears: false, autopetCoop: false, autopetBarn: false },   // v28: tools bought at the barn; 149: auto-petters
    feed: 0,                                            // chicken feed at the coop
    projects: {},                                       // village projects funded: key -> true
    hp: 100, maxHp: 100,                                // health, only lost in the mine
    mineDeepest: 0,                                     // deepest mine floor reached
    climbs: { vent: { rested: 0 }, peak: { rested: 0 } },   // v391 (roadmap 123b): the Ember Vent's and the Smoke Peak's camps: the day each fire was last rested at
    sunken: { rested: 0, beaten: [] },   // v383 (roadmap 122b): the Sunken Cavern's bands: the day its camp's fire was last rested at; v386 (122f): bands whose guardian has fallen
    hollow: { beaten: [], rested: 0, prayed: 0, smeltDay: 0, smelted: 0, crackDay: 0, cracked: 0 },                  // v367 (roadmap 120b): Hollow bands whose guardian is beaten (data/hollow.js), the day the camp's fire was last rested at
    kit: Object.fromEntries(Object.keys(PLACEABLES).map((k) => [k, 0])),   // crafted objects not yet placed
    bagFav: [], bagView: { view: 'grid', sort: 'kind' },   // v113: pinned bag items (ids, see systems/bag.js) and how the Bag shows them
    kitSel: 'sprinkler',                                // object the kit slot places (see systems/placeables.js)
    placed: {},                                         // "x,y" on the farm -> { kind, item, nights }; fruit trees add { age, fruit }
    giants: {},
    layout: 'open',                                     // farm layout (data/layouts.js), chosen on the new game screen
    grownFrom: null,                                    // v341 (roadmap 118c): { w, h } the farm was before it grew on load; systems/clearing.js clutters the new land, then clears it
    bigFarm: false,                                     // v340 (roadmap 118b): the layout at its big size; set for every farm started from v340 (systems/layouts.js startLayout)
    farmForage: [],                                     // woodland layout: forage in the farm's wood today
    pet: null,                                          // the farm pet (systems/pets.js), made from the profile on load
    trainDrops: [], trainDay: 0,                        // v179: what the goods train shed today (systems/train.js)
    birthday: null,                                     // v174: the farmer's { season, d }, set in the Menu (systems/birthday.js)
    dinnerYear: 0,                                      // v174: the year of the last birthday dinner
    statue: null,                                       // v169: { day, who, item } on a birthday, until collected (systems/statue.js)
    horse: null,                                        // { name, map, x, y } once the stable is built (systems/stable.js)
    house: { wall: 0, floor: 0, renos: [], catalogue: false, owned: [] },   // farmhouse decor (systems/house.js); v331: owned, every piece ever bought (the collection)
    wardrobe: { straw: true }, outfit: { shirt: null, jacket: null, pants: null, hat: null, shoes: null }, dyes: {}, patterns: {}, outfits: [], seasonOutfits: {}, looksOwned: [],   // 180i: style cards (data/salon.js)
      // clothing (systems/clothing.js; 180f: saved outfits, systems/outfits.js); a new farmer starts bare-headed, the straw hat in the wardrobe
    profile: null,                                      // farmer profile from the new game screen (data/profile.js); null until chosen
    weather: 'sun', forecast: null,                     // today's and tomorrow's weather (systems/weather.js); forecast rolled on load
    lastWeather: 'sun',                                 // 134e: yesterday's (systems/weatherMoves.js: sweeping the morning after a storm)
    mist: null,                                         // this year's Silvermist day: { year, d }
    debris: null,                                       // weeds, stones, stumps, alders: "x,y" -> { kind, hp?, stage? }; null until systems/clearing.js scatters the start clutter                                         // giant crops: top-left "x,y" on the farm -> crop type
    animals: [],                                        // barn: { kind, name, pet: day last petted, love, days }
    hay: 0,                                             // hay in the barn loft
    barnGoods: { cowmilk: 0, goatmilk: 0 },             // milk waiting in the barn
    skills: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, 0])),    // XP per skill
    gear: freshGear(), finds: [],   // v398 (roadmap 128a): gear pieces and what is worn (systems/gear.js); v36: mine floors whose find is taken
    cavernOpen: false, cavernDeepest: 0,                // v38: the Sunken Cavern's door opened, its deepest floor
    ventOpen: false, ventDeepest: 0,                    // v39: the Ember Vent; floor 10 is the forge
    forged: {}, weaponEnch: {}, toolEnch: {},   // v39: weapon piece -> gem counts, weapon piece -> enchant, tool -> enchant (v398: the trinket is gear)
    weaponTier: {}, weaponKills: {},                   // v282: weapon -> tier (0 to 3), weapon -> defeats while it was yours
    quarryRocks: null,                                 // v44: today's rocks in the quarry (systems/quarry.js)
    spouse: null, wedding: null, roommate: false,      // v52: your spouse's villager id, a wedding { id, day } to come; v53: a roommate
    secretFriend: null,                              // v57: { year, id } for the Longnight Feast
    restore: { given: {}, bundles: {}, rooms: {}, rival: false, done: false },   // v60: systems/restoration.js
    cutscenes: {},                                      // v240: cutscene id -> the day it was seen (systems/cutscene.js)
    quarryBridge: false,                                // v238: the bridge to the quarry is mended (systems/quarry.js)
    orders: { week: -1, offer: [], active: null, done: 0, marks: [] },   // v61: systems/orders.js; 145: marks, orders whose lasting reward was given
    casino: { coins: 0, bought: [] }, desertTraded: 0,   // v64: systems/desert.js
    challenge: { gems: 0, week: -1, offer: [], active: null, done: 0, bought: [] },   // v62: systems/challenges.js
    children: [], baby: null, childAsk: 0,            // v53: children { name, born, hug, love }; a baby on the way { due }
    mail: [], mailRead: [],                          // v48: letters waiting in the mailbox, letters read (systems/mail.js)
    gates: { log: false, rubble: false, key: false },  // v45: the grove log, the railway rubble, the sewer key
    groveStumps: null, trader: { day: 0, bought: {}, once: [] },   // v45: systems/hidden.js
    areaForage: {}, areaForageDay: 0,                 // v43: forage on the beach and in the forest (systems/areas.js)
    pots: {}, legends: [], shimmer: null,              // v42: crab pots on the Wilds pond ('x,y' -> { bait, catch }), legends caught, today's pan spot
    bait: null, tackle: null, tackleUses: 0, bobber: 0, // v41: bait and tackle on the rod, bobber style
    read: [], mastery: { xp: 0, claimed: [] },          // v40: power books read, mastery XP and the skills whose perk is claimed
    slain: {}, goalsClaimed: [],                        // v37: monsters defeated by kind, slaying goals rewarded (systems/guild.js)
    bestiary: { seen: [], drops: {}, elites: [] },   // v260: elites: kinds met as an elite
    specialUsed: false,                                 // v286 (94c): the weapon special has been used once, so its tip stays quiet
    difficulty: 'normal',                               // creatures' damage and health: easy, normal or hard (data/difficulty.js)
    shadows: 'gentle',                                  // roadmap 138c: the Shadows setting, gentle, full or off (data/sanity.js SHADOWS)
    brazier: false,                                     // v260 (85i): the challenge brazier at the lodge burns                  // v252 (85c): kinds met and what each has dropped (systems/bestiary.js)
    recipes: ['friedegg'], fridge: {},                 // v35: dishes you can cook; what the kitchen fridge holds
    luck: 0,                                           // v35: today's luck (systems/buffs.js); v396: food and drink buffs are statuses
    wish: {}, wishfruits: 0,                            // v35: wishfruit sources found, wishfruit eaten
    professions: {},                                    // v34: skill -> [level-5 pick, level-10 pick] (systems/professions.js)
    energyBonus: 0,                                     // derived from skill milestones, see systems/skills.js
    quests: [],                                         // open board requests, see systems/quests.js
    questsDone: 0, questDay: 0,                         // requests completed, last day one was posted
    festivals: {},                                      // "key-year" -> { item, rank } once entered
    npcs: Object.fromEntries(NPCS.map((d) => [d.id, { pts: 0, talked: 0, gifted: 0, reward: false, scenes: [], known: {}, dating: false, shown: null }])),
  };
}

export function merge(saved) {
  const fresh = newState();
  const s = Object.assign(fresh, saved);
  s.seeds = Object.assign(newState().seeds, saved.seeds || {});
  s.bag = Object.assign(newState().bag, saved.bag || {});
  if (saved.outfit === undefined) s.outfit.hat = 'straw';   // a save from before clothing always wore the straw hat (new farms start bare-headed)
  const ho = saved.hollow;   // v367
  s.hollow = { beaten: Array.isArray(ho?.beaten) ? ho.beaten.filter((b) => typeof b === 'string') : [], rested: Number.isFinite(ho?.rested) ? ho.rested : 0,
    prayed: Number.isFinite(ho?.prayed) ? ho.prayed : 0,   // v370 (v396: the ward is a status)
    smeltDay: Number.isFinite(ho?.smeltDay) ? ho.smeltDay : 0, smelted: Number.isFinite(ho?.smelted) ? ho.smelted : 0,   // v371
    crackDay: Number.isFinite(ho?.crackDay) ? ho.crackDay : 0, cracked: Number.isFinite(ho?.cracked) ? ho.cracked : 0 };   // v372
  const cl = saved.climbs;   // v391
  s.status = { player: Array.isArray(saved.status?.player) ? saved.status.player : [] };   // v396: checked after the migrations, below
  s.climbs = Object.fromEntries(['vent', 'peak'].map((k) => [k, { rested: Number.isFinite(cl?.[k]?.rested) ? cl[k].rested : 0 }]));
  const su = saved.sunken;   // v383
  s.sunken = { rested: Number.isFinite(su?.rested) ? su.rested : 0, beaten: Array.isArray(su?.beaten) ? su.beaten.filter((b) => typeof b === 'string') : [] };
  const bl = saved.binLast;   // v236
  s.binItems = Object.fromEntries(Object.entries(saved.binItems && typeof saved.binItems === 'object' ? saved.binItems : {})   // 142
    .filter(([, e]) => e && ITEMS[e.k] && e.n > 0 && e.t >= 0 && e.t <= 3 && Number.isFinite(e.value)));
  const ds = saved.dayStart;
  s.dayStart = ds && Number.isFinite(ds.day) && Number.isFinite(ds.gold) ? { day: ds.day, gold: ds.gold, fish: Number(ds.fish) || 0, slain: Number(ds.slain) || 0,
    skills: Array.isArray(ds.skills) ? ds.skills.filter((x) => x && typeof x.skill === 'string') : [] } : null;
  s.binLast = bl && ITEMS[bl.k] && bl.n > 0 && bl.t >= 0 && bl.t <= 3 ? { k: bl.k, t: bl.t, n: bl.n, value: bl.value || 0 } : null;
  s.npcs = Object.assign(newState().npcs, saved.npcs || {});
  for (const st of Object.values(s.npcs)) if (!st.known || typeof st.known !== 'object') st.known = {};   // v48: gift tastes learned
  for (const st of Object.values(s.npcs)) if (st.said) st.said = cleanSaid(st.said);   // 244: what they said to you lately
  for (const [id, st] of Object.entries(s.npcs)) if (st.story) st.story = cleanStory(id, st.story);   // 244: how much of their own story they have told you (none: no record)
  // 232: the gift on their shelf; an older save starts with one it remembers they loved
  for (const st of Object.values(s.npcs)) if (!Object.hasOwn(ITEMS, st.shown ?? '')) st.shown = Object.keys(st.known).filter((k) => st.known[k] === 'loved' && Object.hasOwn(ITEMS, k)).pop() || null;
  if (!MAPS[s.map]) s.map = 'farm';
  s.upgrades = Object.assign(newState().upgrades, saved.upgrades || {});
  s.built = Object.assign(newState().built, saved.built || {});
  if (!Array.isArray(s.forage)) s.forage = [];
  if (!Array.isArray(s.wildWeeds)) s.wildWeeds = [];
  if (!Array.isArray(s.boulders)) s.boulders = [];
  if (!Array.isArray(s.oldTrees)) s.oldTrees = [];
  { const d = saved.dusk || {}, c = d.cata || {};   // 97a; 97c: the pieces and the catacombs' steps, junk dropped
    s.dusk = { key: !!d.key, door: !!d.door, blade: !!d.blade, barrowChest: !!d.barrowChest,
      pieces: [...new Set((Array.isArray(d.pieces) ? d.pieces : []).filter((p) => PIECE_KEYS.includes(p)))],
      cata: { sconces: [...new Set((Array.isArray(c.sconces) ? c.sconces : []).filter((i) => Number.isInteger(i) && i >= 0 && i < 4))],
        ...Object.fromEntries(['levers', 'brazier', 'gallery', 'waves', 'boss'].map((k) => [k, !!c[k]])) },
      briar: cleanBriar(d.briar), yard: cleanYard(d.yard) }; }   // 203
  s.sunstair = cleanStair(saved.sunstair);   // 279
  s.dunes = cleanDunes(saved.dunes);   // 276
  s.cutWeeds = Object.fromEntries(Object.entries(saved.cutWeeds && typeof saved.cutWeeds === 'object' ? saved.cutWeeds : {}).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.filter((t) => typeof t === 'string')]));   // v303
  if (!Array.isArray(s.chickens)) s.chickens = [];
  if (!s.projects || typeof s.projects !== 'object') s.projects = {};
  if (!s.greenSoil || typeof s.greenSoil !== 'object') s.greenSoil = {};
  if (!s.islandSoil || typeof s.islandSoil !== 'object') s.islandSoil = {};   // v65
  if (!s.lostFound || typeof s.lostFound !== 'object') s.lostFound = {};   // v71
  s.theatre = { day: saved.theatre?.day || 0, seen: { ...(saved.theatre?.seen || {}) } };   // v70
  s.arcade = { best: { ...(saved.arcade?.best || {}) }, prized: [...(saved.arcade?.prized || [])] };
  s.market = { day: saved.market?.day || 0, bought: { ...(saved.market?.bought || {}) }, pulls: saved.market?.pulls || 0 };   // v69
  const mu = saved.museum || {};   // v68
  s.museum = { donated: [...(mu.donated || [])], rewards: [...(mu.rewards || [])], notes: [...(mu.notes || [])], dug: [...(mu.dug || [])], spots: { ...(mu.spots || {}) }, spotDay: mu.spotDay || 0, ach: [...(mu.ach || [])] };
  s.nuts = { ...newState().nuts, ...(saved.nuts || {}) };   // v66
  for (const k of ['found', 'crops', 'digs', 'bought', 'peakNuts', 'puzzles', 'stones']) s.nuts[k] = [...(s.nuts[k] || [])];
  s.isle = cleanIsle(saved.isle);   // 271
  if (!s.qbag || typeof s.qbag !== 'object') s.qbag = {};
  s.kit = Object.assign(newState().kit, saved.kit || {});
  const sj = saved.journal || {};   // v114
  s.journal = { story: { ...(sj.story || {}) }, log: [...(sj.log || [])], seen: [...(sj.seen || [])], pins: [...(sj.pins || [])], track: sj.track || null, markers: sj.markers !== false };
  const fw = saved.firstWeek || {};   // v122
  const gd = fw.guide;   // v308
  s.firstWeek = { arrived: !!fw.arrived, done: { ...(fw.done || {}) }, paid: { ...(fw.paid || {}) }, over: !!fw.over, guide: gd ? { step: gd.v === GUIDE_VERSION ? +gd.step || 0 : 0, off: !!gd.off, skipped: !!gd.skipped, v: GUIDE_VERSION, ...(gd.shopped ? { shopped: true } : {}) } : { step: 0, off: false, skipped: false, v: GUIDE_VERSION } };   // v310: steps saved under older numbers start again (done ones pass at once); 136c: shopped, Fenn's counter seen; v319: a farm from before the guide is decided by migration 8
  s.reckoning = { ...newState().reckoning, ...(saved.reckoning || {}) };   // v128
  const snty = saved.sanity || {};   // roadmap 138a
  s.sanity = { v: Number.isFinite(snty.v) ? Math.max(0, Math.min(100, snty.v)) : 100, sleepless: !!snty.sleepless, shown: !!snty.shown };
  const sm = saved.music || {};   // v318
  s.music = { history: Array.isArray(sm.history) ? sm.history.filter((x) => typeof x === 'string').slice(0, 8) : [], lastFor: sm.lastFor && typeof sm.lastFor === 'object' ? { ...sm.lastFor } : {} };
  s.tips = Array.isArray(saved.tips) ? saved.tips.filter((id) => typeof id === 'string') : [];   // v311; v319: tips added since are settled after migrate() below
  s.talks = cleanTalks(saved.talks, NPCS.map((d) => d.id));   // 134h
  const sn = saved.news || {}, st = sn.today || {};   // v153
  s.news = { day: sn.day || 0, yesterday: { ...(sn.yesterday || {}) }, today: { museumAt: st.museumAt || 0, spouseAt: st.spouseAt || null, quests: [...(st.quests || [])], skills: [...(st.skills || [])], renos: [...(st.renos || [])], sets: [...(st.sets || [])], placed: [...(st.placed || [])] } };   // 137a: the house
  s.partner = { ...newState().partner, energy: s.maxEnergy, hp: s.maxHp, ...(saved.partner || {}) };   // v143: hp   // v130; v131: a farm with a bigger energy bar starts them at its top
  s.partner.played = !!(saved.partner?.played || saved.partner?.picked);   // 443: has played here, so has a bed; picked: chose their look
  s.partner.look = { ...PARTNER.look, ...(saved.partner?.look || {}) };   // v142
  s.partner.outfit = { ...BARE, ...(saved.partner?.outfit || {}) };   // 447; outfits are tidied on loading (systems/outfits.js)
  const ps = saved.partner?.sanity || {};   // 138e: farmer two's; older saves start at 100
  s.partner.sanity = { v: Number.isFinite(ps.v) ? Math.max(0, Math.min(100, ps.v)) : 100, sleepless: !!ps.sleepless, shown: !!ps.shown };
  s.partner.skills = { ...newState().partner.skills, ...(saved.partner?.skills || {}) };   // v332; a save from before is decided by migration 10
  s.partner.professions = Object.fromEntries(Object.entries(saved.partner?.professions || {}).map(([k, v]) => [k, Array.isArray(v) ? [...v] : []]));
  if (s.partner.at && !MAPS[s.partner.at.map]) s.partner.at = null;
  if (!Array.isArray(s.bagFav)) s.bagFav = [];   // v113
  s.bagView = { ...newState().bagView, ...(saved.bagView || {}) };
  s.skills = Object.assign(newState().skills, saved.skills || {});
  if (!s.professions || typeof s.professions !== 'object') s.professions = {};
  if (!Array.isArray(s.recipes)) s.recipes = ['friedegg'];
  if (!Array.isArray(s.finds)) s.finds = [];
  if (!s.slain || typeof s.slain !== 'object') s.slain = {};
  const sb = saved.bestiary || {};   // v252 (85c)
  s.bestiary = { seen: [...(sb.seen || [])], drops: Object.fromEntries(Object.entries(sb.drops || {}).map(([k, v]) => [k, [...v]])), elites: [...(sb.elites || [])] };
  s.brazier = saved.brazier === true;   // v260
  if (!DIFFICULTIES[s.difficulty]) s.difficulty = DEFAULT_DIFFICULTY;   // older saves: normal
  if (!SHADOWS.settings[s.shadows]) s.shadows = SHADOWS.setting;   // 138c: older saves: gentle
  s.specialUsed = saved.specialUsed === true;   // v286
  if (!Array.isArray(s.read)) s.read = [];
  if (!s.pots || typeof s.pots !== 'object') s.pots = {};
  if (!Array.isArray(s.legends)) s.legends = [];
  s.mastery = Object.assign({ xp: 0, claimed: [] }, s.mastery || {});
  for (const k of ['forged', 'weaponEnch', 'toolEnch', 'weaponTier', 'weaponKills']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};   // v282: tiers and defeats
  if (!Array.isArray(s.goalsClaimed)) s.goalsClaimed = [];
  if (!s.fridge || typeof s.fridge !== 'object') s.fridge = {};
  { const v = saved.sights || {}, whole = (n, most) => (Number.isInteger(n) && n > 0 ? Math.min(n, most) : 0);   // 205
    s.sights = { seen: [...new Set(Array.isArray(v.seen) ? v.seen : [])].filter((k) => SIGHTS.ids.includes(k)), trail: whole(v.trail, TRAIL.length), find: whole(v.find, Infinity) }; }
  s.traditions = { blessed: saved.traditions?.blessed || 0, floated: [...(saved.traditions?.floated || [])] };   // v110
  s.gates = Object.assign(newState().gates, saved.gates || {});   // v45
  for (const k of ['mail', 'mailRead', 'children']) if (!Array.isArray(s[k])) s[k] = [];   // v48, v53
  s.casino = { coins: saved.casino?.coins || 0, bought: [...(saved.casino?.bought || [])] };   // v64
  const sc = saved.challenge || {};   // v62
  s.challenge = { gems: sc.gems || 0, week: sc.week ?? -1, offer: [...(sc.offer || [])], active: sc.active ? { ...sc.active } : null, done: sc.done || 0, bought: [...(sc.bought || [])] };
  const so = saved.orders || {};   // v61
  s.orders = { week: so.week ?? -1, offer: [...(so.offer || [])], active: so.active ? { ...so.active } : null, done: so.done || 0, marks: Array.isArray(so.marks) ? so.marks.filter((k) => typeof k === 'string') : [] };   // 145
  s.cutscenes = saved.cutscenes && typeof saved.cutscenes === 'object' ? { ...saved.cutscenes } : {};   // v240
  if (s.cutscenes.nightfall && Array.isArray(s.recipes) && !s.recipes.includes('lampbroth')) s.recipes.push('lampbroth');   // 138d: the Lamplighter's scene seen before he taught the broth
  const rs = saved.restore || {};   // v60
  s.restore = { given: { ...(rs.given || {}) }, bundles: { ...(rs.bundles || {}) }, rooms: { ...(rs.rooms || {}) }, rival: !!rs.rival, done: !!rs.done };
  const va = saved.valley || {};   // 143: a save from before starts unseeded, so its first check writes what it has reached quietly
  s.valley = { got: Object.fromEntries(Object.entries(va.got || {}).filter(([k, d]) => typeof k === 'string' && Number.isFinite(d))),
    carved: Array.isArray(va.carved) ? va.carved.filter((k) => typeof k === 'string') : [], wins: Number.isFinite(va.wins) ? va.wins : 0,
    winDay: Number.isFinite(va.winDay) ? va.winDay : 0, seeded: !!va.seeded };
  s.trader = { day: saved.trader?.day || 0, bought: { ...(saved.trader?.bought || {}) }, once: [...(saved.trader?.once || [])] };
  if (!s.wish || typeof s.wish !== 'object') s.wish = {};   // v34: skills already at 5 or 10 offer their picks
  s.barnGoods = Object.assign(newState().barnGoods, saved.barnGoods || {});
  if (!s.placed || typeof s.placed !== 'object') s.placed = {};
  if (!s.sites || typeof s.sites !== 'object') s.sites = {};
  s.mill = { in: { ...(saved.mill?.in || {}) }, out: { ...(saved.mill?.out || {}) } };
  s.pond = Object.assign(newState().pond, saved.pond || {});
  s.slimes = Object.assign(newState().slimes, saved.slimes || {});
  if (!s.hut || typeof s.hut !== 'object') s.hut = {};
  s.cave = { ...newState().cave, ...(saved.cave || {}), items: { ...(saved.cave?.items || {}) } };
  s.coopGoods = Object.assign({}, saved.coopGoods || {});
  if (!s.goodsTier || typeof s.goodsTier !== 'object') s.goodsTier = {};
  s.levels = Object.assign(newState().levels, saved.levels || {});
  s.levelUp = Object.assign(newState().levelUp, saved.levelUp || {});
  s.ranch = Object.assign(newState().ranch, saved.ranch || {});
  if (!s.giants || typeof s.giants !== 'object') s.giants = {};
  if (!LAYOUTS[s.layout]) s.layout = 'open';
  s.house = Object.assign(newState().house, saved.house || {});   // pre-v22 saves keep the original farm
  s.house.owned = Array.isArray(s.house.owned) ? s.house.owned.filter((k) => typeof k === 'string') : [];   // v331; a save from before is credited by migration 9
  if (!Array.isArray(s.farmForage)) s.farmForage = [];
  // v21: saves from before character creation keep the look they had. A null profile is a new farm
  // that has not finished the new game screen yet, so it stays null and the screen opens again.
  if (saved.profile === undefined || (saved.profile !== null && typeof saved.profile !== 'object')) s.profile = structuredClone(DEFAULT_PROFILE);
  else if (!s.profile) s.profile = null;
  else s.profile = { ...structuredClone(DEFAULT_PROFILE), ...s.profile, look: { ...DEFAULT_PROFILE.look, ...s.profile.look } };
  if (!s.debris || typeof s.debris !== 'object') s.debris = null;   // pre-v19 saves get a lighter grove on load
  if (!s.festivals || typeof s.festivals !== 'object') s.festivals = {};
  if (!Array.isArray(s.animals)) s.animals = [];
  if (!Array.isArray(s.quests)) s.quests = [];
  if (!PLACEABLES[s.kitSel]) s.kitSel = 'sprinkler';
  migrate(s, saved);   // old saves' upgrades (core/migrations.js), then the checks below
  s.status.player = checkSaved('statuses', s.status.player);   // v396: each status record checked (systems/status/persist.js)
  s.gear = checkGear(s.gear);   // v398: every gear piece and slot checked (after migration 18 made them from old saves)
  // v319 (roadmap 111): tips added since this farm was saved are marked seen once it is past its first week (core/stage.js).
  // A save with a tip list but no generation is from v311 to v318 (generation 1); one with neither, from before the tips.
  const tipsFrom = Number.isInteger(saved.tipsGen) ? saved.tipsGen : Array.isArray(saved.tips) ? 1 : 0;
  s.tips = catchUp(s.tips, TIPS, tipsFrom, farmStage(s));
  s.tipsGen = TIPS_GEN;
  if (!CROPS[s.seedSel]) s.seedSel = 'turnip';
  // 442: farmer two's own picks; a save from before shared yours
  if (!CROPS[saved.partner?.seedSel]) s.partner.seedSel = s.seedSel;
  if (!PLACEABLES[saved.partner?.kitSel]) s.partner.kitSel = s.kitSel;
  if (!(s.slot >= 0 && s.slot < SLOT_COUNT)) s.slot = 0;
  // v300: the item slots hold item keys the game still knows, or nothing
  s.itemSlots = Array.from({ length: ITEM_SLOTS }, (_, i) => (typeof s.itemSlots?.[i] === 'string' && ITEMS[s.itemSlots[i]] ? s.itemSlots[i] : null));
  return s;
}

// v127: the save slots live in core/slots.js, light enough for the title screen to read before the game loads.
export { currentSlot, slotInfo } from './slots.js';

// The slot's farm (core/slots.js savedFarm: the newest save that can be read), or a new one.
export function load() {
  return savedFarm(currentSlot(), merge) || newState();
}

// v127: makes slot n the one in play and returns its farm (a new one if the slot is empty).
export function useSlot(n) {
  setSlot(n);
  return load();
}

function farmFrom(read) {
  try {
    const d = JSON.parse(read());
    if (d && d.day) return merge(d);
  } catch (e) { /* storage unavailable or a damaged save */ }
  return null;
}

// v118: the farm as it was when you woke, saved each night beside the live save.
export const restoreMorning = () => farmFrom(() => localStorage.getItem(morningKey(currentSlot())));

// 195: the earlier copies of the farm in play (core/copies.js), newest first, and one of them loaded.
export const earlierCopies = () => copiesOf(saveKey(currentSlot()));
export const restoreCopy = (id) => farmFrom(() => readCopy(saveKey(currentSlot()), id));
// Before a farm is replaced by another: keeps the slot's farm as last saved.
export function keepReplaced() {
  const base = saveKey(currentSlot());
  try { keepCopy(base, 'replaced', localStorage.getItem(base) || localStorage.getItem(morningKey(currentSlot()))); }
  catch (e) { /* no room or no storage: the replacing goes on */ }
}

// Save files: a small envelope around the state, so a file says what it is.
export const SAVE_FILE_TAG = 'hollowmere-farm';

export function exportSave(S) {
  return JSON.stringify({ game: SAVE_FILE_TAG, version: 1, saved: new Date().toISOString(), S }, null, 1);
}

// Returns a merged state from a save file's text, or throws an Error with a reason players can read.
// Also accepts a bare state object (an older export or a copied localStorage value).
export function importSave(text) {
  let d;
  try { d = JSON.parse(text); } catch (e) { throw new Error('That file is not a Hollowmere save (it is not valid JSON).'); }
  const S = d && d.game === SAVE_FILE_TAG ? d.S : d;
  if (!S || typeof S !== 'object' || !(S.day >= 1) || typeof S.gold !== 'number') throw new Error('That file does not contain a Hollowmere farm.');
  return merge(S);
}

// Saves the farm; night: true (from bed) also keeps it as this morning's copy, and (195) the morning before joins the
// earlier copies, which make room when storage is full. v118: a save that fails
// (storage full or blocked) says so, since the farm would be lost on closing.
export function save({ night = false } = {}) {
  try {
    if (!globalThis.localStorage) return;   // Node (tools/balance.mjs, tests) has no storage
    if (playedElsewhere()) { emit('farm:elsewhere'); return; }   // 199: another tab has a newer one
    // 209: while a scene shows a place you are not in (G.cut.unseen), you are saved where you really stand
    const text = JSON.stringify(G.cut?.unseen ? { ...G.S, ...G.cut.back } : G.S), here = currentSlot(), base = saveKey(here);
    const bases = [base, ...Array.from({ length: SLOTS }, (_, i) => saveKey(i + 1)).filter((b) => b !== base)];
    writeSafely(base, text, bases);
    if (!night) return;
    const before = localStorage.getItem(morningKey(here));
    writeSafely(morningKey(here), text, bases);
    if (before && earlierDay(before, G.S)) try { keepCopy(base, 'morning', before); } catch (e) { /* full: the farm itself is saved */ }
  } catch (e) {
    notify('Your farm could not be saved: this browser\'s storage is full or blocked. Export a save file from the menu to keep it.');
  }
}

// Whether a saved farm is an earlier day of S, not another farm (which keepReplaced has already kept).
function earlierDay(text, S) {
  try { const d = JSON.parse(text); return d.day < S.day && d.profile?.farm === S.profile?.farm && d.profile?.name === S.profile?.name; }
  catch (e) { return false; }
}
