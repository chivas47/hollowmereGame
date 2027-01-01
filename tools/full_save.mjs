#!/usr/bin/env node
// 237: writes tests/saves/r<version>.json, a late farm with something in every part of the save, so the tests, the
// polish sweep and the play bot load what players of this version have. Run it when core/migrations.js gets a new step
// (tests/saves.test.mjs asks for it), after filling in below what the step or the update added:
//   node tools/full_save.mjs            a farm the balance bot played for two years, then the lives it does not lead
// Values must be ones a farm can really have: the play bot plays the newest save and reports what breaks.
// Saves already there are never written again: each is what that version really saved.
import { existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { SAVE_VERSION } = await import('../src/core/migrations.js');
const FILE = new URL(`../tests/saves/r${SAVE_VERSION}.json`, import.meta.url).pathname;
if (existsSync(FILE)) { console.error(`${FILE} is already there; saves of a version are kept as they were made.`); process.exit(1); }

// the same rolls each time
let seed = 20261224;
Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
process.argv.push('--days', '232', '--runs', '1', '--out', join(tmpdir(), 'full_save_report.md'));
await import('./balance.mjs');

const load = (f) => import(`../src/${f}.js`);
const { G } = await load('core/game'), { merge } = await load('core/state');
const S = G.S, day = S.day, pick = (o, n) => Object.keys(o).slice(0, n), fill = (o, more) => Object.assign(o, more);
const { DEFAULT_PROFILE } = await load('data/profile'), { CLOTHES } = await load('data/clothing'), { SIGHTS } = await load('data/sights');
const { ITEMS } = await load('data/items'), { MUSEUM_ITEMS } = await load('data/museum'), { PIECE_KEYS } = await load('data/catacombs');
const { freshYard } = await load('data/mournfield'), { ROOT_KEYS } = await load('data/briarwild'), { BANDS } = await load('data/hollow');
const { QUESTIONS } = await load('data/conversations'), { TIPS } = await load('data/tips'), { MONSTERS } = await load('data/monsters');
const { saveOutfit } = await load('systems/outfits');
const { STORY } = await load('data/journal');
const { ORDERS } = await load('data/orders'), { CHALLENGES } = await load('data/challenges'), { GEAR_BASES, GEAR_SLOTS, SLOT_KIND } = await load('data/gear');
const { giveGear, equip, carried } = await load('systems/gear'), { rollPiece } = await load('systems/gearRolls'), status = await load('systems/status/index');

// The farmer, their clothes, and farmer two
S.profile = { ...structuredClone(DEFAULT_PROFILE), name: 'Wren', farm: 'Longacre', favourite: 'rain on the roof', pet: 'dog', pronouns: 'she', traits: [], look: { ...DEFAULT_PROFILE.look, hair: '#b5452f', long: true } };
const wear = (slot) => Object.keys(CLOTHES).filter((k) => CLOTHES[k].slot === slot);
for (const slot of ['shirt', 'jacket', 'pants', 'hat', 'shoes']) { const [k, other] = wear(slot); if (k) { S.outfit[slot] = k; S.wardrobe[k] = true; } if (other) S.wardrobe[other] = true; }
S.dyes[S.outfit.shirt] = '#8a5aa8'; S.patterns[S.outfit.shirt] = 'stripes'; S.outfits = [null, null]; saveOutfit(0, 'Sunday'); S.seasonOutfits = { Winter: 0 }; S.looksOwned = ['braid'];
fill(S.partner, { name: 'Sorrel', at: { map: 'farm', x: 200, y: 180, dir: 'left' }, slot: 3, played: true, picked: true, energy: 140, hp: 71, professions: { farming: ['tiller'] }, energyBonus: 10, maxEnergy: 280, maxHp: 110, sanity: { v: 64, sleepless: true, shown: true } });
S.partner.look.hair = '#d9a441'; S.partner.outfit.hat = 'straw'; for (const k of Object.keys(S.partner.skills)) S.partner.skills[k] = 1800;
S.birthday = { season: 'Autumn', d: 12 }; S.dinnerYear = 2; S.statue = { day, who: 'ines', item: 'honey' };

fill(S, { map: 'town', x: 8 * 16 + 8, y: 3 * 16 + 12, dir: 'left', slot: 4, time: 11 * 60 + 20, hints: false });

// Home and family
fill(S, { spouse: 'ines', children: [{ name: 'Ash', born: day - 60, hug: day - 1, love: 40 }], baby: { due: day + 6 }, childAsk: day - 9, secretFriend: { year: 2, id: 'bram' }, cavernOpen: true, cavernDeepest: 34, ventOpen: true, ventDeepest: 10 });
Object.values(S.npcs).forEach((n, i) => fill(n, { pts: 400 + i * 60, talked: day - 1, gifted: day - 2, scenes: [2], known: { honey: 'loved' }, shown: 'honey' })); S.npcs.ines.dating = true; S.npcs.ines.pts = 2500;
S.pet = { kind: 'dog', look: 1, name: 'Moth', friend: 620, patDay: day - 1, bowlDay: day - 1, hat: null, hats: [] };
fill(S.house, { wall: 2, floor: 3, catalogue: true }); S.fridge = { egg: 4 }; S.mail = ['welcome'];
fill(S.slimes, { n: 6, trough: day, balls: 2 }); fill(S.built, { slimepen: true, clocktower: true, wayhollow: true }); fill(S.sites, { slimepen: { x: 30, y: 20 }, clocktower: { x: 36, y: 20 }, wayhollow: { x: 40, y: 20 } });
fill(S.mill, { in: { wheat: 6 }, out: { flour: 3 } }); S.hut = { turnip: [3, 1, 0, 0] }; S.giants = { '30,12': 'pumpkin' }; S.lostFound = { egg: [1, 0, 2, 0] }; S.farmForage = [{ x: 28, y: 10, k: 'blackberry' }];
fill(S.pond, { n: 7, cap: 7, ask: { violet: 1 } }); S.levels.coop = 1; S.chickens.length = Math.min(8, S.chickens.length); fill(S.levelUp, { coop: true }); S.upgrades.pan = 1;

// What was seen, read and talked about
const [q] = Object.keys(QUESTIONS);
S.talks = { asked: { ines: { [q]: { a: 0, day: day - 3, told: true } } }, wore: { outfit: { ...S.outfit }, piece: 'linen', since: day - 2, seen: ['bram'] } };
S.journal = { story: Object.fromEntries(STORY.slice(0, 3).map((s, i) => [s.id, 5 + i * 9])), log: [{ text: 'Turnips for Ines', day: day - 4 }], seen: ['farm', 'town', 'mine'], pins: [{ map: 'town', text: 'Ask Fenn about seeds' }], track: 'hope:wing', markers: false };
fill(S.firstWeek, { arrived: true, over: true }); fill(S.firstWeek.guide, { step: 4, off: true, skipped: true }); S.tips = TIPS.map((t) => t.id);
S.music = { history: ['farm_spring'], lastFor: { farm: 'farm_spring' } }; S.reckoning = { done: 225, points: 14, lamps: 3, pending: false, again: 0, lid: false };
fill(S.news.today, { museumAt: 3, spouseAt: 'farm', quests: ['bram'], skills: ['farming'], renos: ['Corner room'], sets: ['cottage'], placed: ['chest'] });
S.sights = { seen: SIGHTS.ids.slice(0, 5), trail: 2, find: day - 1 }; S.traditions = { blessed: day - 5, floated: [1, 2] }; S.shortcuts = { ridge: true };
S.theatre = { day: day - 6, seen: { ines: 33 } }; S.arcade = { best: { crows: 2100, runner: 900 }, prized: ['crows'] };
fill(S.market.bought, { 'cart:bait': 1 }); S.museum = { donated: MUSEUM_ITEMS.slice(0, 8), rewards: [5], notes: [1, 2, 3], dug: [1], spots: { wilds: '6,7' }, spotDay: day, ach: ['earn1', 'earn2'] };

// The far maps and the deep places
S.islandSoil = { '5,6': { w: true, crop: { type: 'melon', age: 3, dead: false } } }; S.boatFixed = true;
fill(S.nuts, { have: 7, found: ['5,6'], crops: ['melon'], fish: 3, digDay: day, digs: ['4,5'], siteDigs: 2, bridge: true, bought: ['islandhat'], peak: true, peakDeepest: 6, peakNuts: [5], summit: true, puzzles: ['chimes'], chime: 0, stones: ['2,4'], stonesDay: day });
fill(S.dusk, { key: true, door: true, blade: true, pieces: [...PIECE_KEYS], barrowChest: true, cata: { sconces: [0, 2], levers: true, brazier: true, gallery: true, waves: true, boss: true }, briar: { fire: true, roots: ROOT_KEYS.slice(0, 2), boss: true, chest: true, caches: [0, 2] }, yard: Object.fromEntries(Object.keys(freshYard()).map((k) => [k, true])) });
// 276, 279: the Dunes with the vault done, the Sunless Stair part way and five of the eight pages
{ const { freshDunes, DUNES, DISC_KEYS, EYE_KEYS, CHEST_KEYS } = await load('data/dunes'), week = Math.floor((day - 1) / 7);
  S.dunes = { ...freshDunes(), found: Object.keys(DUNES.places), discs: [...DISC_KEYS], court: [0, 0, 1, 0, 0], mirrors: [0, 0, 0, 0, 0], gate: true, eyes: [...EYE_KEYS], beaten: true, chests: [...CHEST_KEYS], token: true, truth: false, pages: 5, wagon: day - 5, digDay: day, digs: ['14,24'], week, nook: 3, taken: true };
  S.sunstair = { best: 4, week, chests: [3], king: false }; fill(S.bag, { pricklefruit: 3, dunedate: 2 }); }
if (!S.read.length) S.read = ['pw_tailwind'];   // a power book the bot had no luck finding
// 271, 274: the island: two of the log's pages, a stone bird turned, the camp and today's trail begun
fill(S.isle, { log: ['log1', 'log2'], sides: { landing: 'south' }, camp: true, trail: { day, at: 2 } });
S.cutWeeds = { gloamwood: ['4,5'] }; S.climbs = { vent: { rested: day - 8 }, peak: { rested: day - 7 } }; S.sunken = { rested: day - 6, beaten: ['streets'] };
S.hollow = { beaten: BANDS.slice(0, 2).map((b) => b.id), rested: day - 5, prayed: day - 4, smeltDay: day - 3, smelted: 2, crackDay: day - 2, cracked: 1 };
S.bestiary = { seen: pick(MONSTERS, 6), drops: { [pick(MONSTERS, 1)[0]]: ['gel'] }, elites: pick(MONSTERS, 2) }; S.brazier = true; S.goalsClaimed = [pick(MONSTERS, 1)[0]]; S.specialUsed = true; S.difficulty = 'hard'; S.shadows = 'full';
fill(S.sanity, { v: 58, sleepless: true, shown: true });
for (const uid of carried().slice(6)) delete S.gear.items[uid];   // room in the gear bag
for (const slot of GEAR_SLOTS) {   // a rolled piece worn in every slot (a one-handed weapon, so the off hand is free)
  const kind = SLOT_KIND[slot], base = Object.keys(GEAR_BASES).filter((k) => GEAR_BASES[k].kind === kind && k !== 'oldblade' && !Object.values(S.gear.worn).some((u) => S.gear.items[u]?.base === k) && (kind !== 'weapon' || GEAR_BASES[k].hands === 1))[0];
  if (equip(giveGear(base, rollPiece({ level: 20, base })), slot) !== slot) throw new Error(`nothing worn in ${slot}`);
}
S.gear.lost.push({ base: 'oldblade', rarity: 'common', level: 1, affixes: [] });
const main = S.gear.worn.mainHand; S.forged = { [main]: { heartstone: 1 } }; S.weaponEnch = { [main]: 'vampiric' }; S.weaponTier = { [main]: 1 }; S.toolEnch = { can: 'bottomless' };
status.apply('player', 'food', { until: S.time + 120, params: { levels: { farming: 2 } }, source: 'friedegg' });

// Offers, orders and small counts
const [order] = pick(ORDERS, 1), [challenge] = pick(CHALLENGES, 1);
fill(S.orders, { active: { key: order, due: day + 3, given: 2 } }); S.challenge = { gems: 12, week: 33, offer: pick(CHALLENGES, 2), active: { key: challenge, due: day + 8, given: 40 }, done: 1, bought: ['sablemask'] };
S.casino = { coins: 340, bought: ['dealerhat'] }; S.desertTraded = day - 12; S.trader = { day: day - 1, bought: { coal: 1 }, once: ['wishfruit'] }; S.restore.rival = false;
fill(S, { mastery: { xp: 15100, claimed: ['farming'] }, tackle: null, tackleUses: 0, bobber: 2, trainDrops: [{ x: 8, y: 9, item: 'coal', n: 2 }], trainDay: day, wishfruits: 1, weather: 'rain', lastWeather: 'storm' });
S.itemSlots = ['honey', null, 'egg']; S.bagFav = ['honey']; S.bagView = { view: 'list', sort: 'name' };
S.binItems = { 'turnip|0': { k: 'turnip', t: 0, n: 3, value: 105 } }; S.binLast = { k: 'turnip', t: 0, n: 3, value: 105 }; S.bin = 105;
if (!ITEMS.honey) throw new Error('honey is gone: use another item');

const out = JSON.parse(JSON.stringify(merge(JSON.parse(JSON.stringify(S)))));
writeFileSync(FILE, JSON.stringify(out));
console.log(`Wrote ${FILE}: day ${out.day}, version ${out.v}, ${Math.round(JSON.stringify(out).length / 1024)} KB.`);
const lost = Object.keys(S).filter((k) => JSON.stringify(sorted(S[k])) !== JSON.stringify(sorted(out[k])));
if (lost.length) for (const k of lost) console.log(`merge() changed ${k}:\n  ${JSON.stringify(sorted(S[k])).slice(0, 300)}\n  ${JSON.stringify(sorted(out[k])).slice(0, 300)}`);
function sorted(o) { return Array.isArray(o) ? o.map(sorted) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, sorted(o[k])])) : o; }
process.exit(0);
