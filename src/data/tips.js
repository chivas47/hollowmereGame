// v311 (roadmap 103): first-time tips (systems/tips.js, ui/tips.js). The first time something new happens (a geode
// in the bag, energy running down, food you can eat, the night getting late), a small card says in a line or two
// what it is for and what to do, once per farm. Some point the guide's arrow at where to go (aim: a map and a tile
// character there). Each: id, since (v319, roadmap 111: the generation it came in; a farm past its first week marks
// newer ones seen on load, core/stage.js catchUp, so a tip added later never teaches a veteran: give a new tip the
// next number), when(S, f), still(S, f) (440: whether it is still worth saying when its turn comes, for a tip whose when
// is a moment, as coming into the bag is; without it, when is asked again) with the facts systems/tips.js works out (f.got(k): k came into the bag just
// now; f.gotAny(test)), title, text (a function, so keys show as bound), aim. Plain words, no walls of text.
import { keyHint, pressKey } from '../core/controls.js';
import { ITEMS, amount } from './items.js';
import { CROPS } from './crops.js';
import { SHOPS } from './town.js';
import { CRACK_COST } from './guild.js';
import { QUEST } from './quests.js';
import { UPGRADES, COAL_COST } from './upgrades.js';
import { MACHINES } from './crafting.js';
import { fmtGold } from '../core/format.js';
import { TILE } from './tiles.js';

const sold = (S) => S.bin > 0 || S.earned > 0;   // something went in the bin, tonight or ever
const isOre = (k) => /ore$/.test(ITEMS[k]?.name || '') && ITEMS[k]?.material;
const smith = () => SHOPS.smithy.keeper;
export const TIPS = [
  { id: 'geode', since: 1, title: 'A geode', when: (S, f) => f.gotAny((k) => ITEMS[k]?.geode), still: (S, f) => f.has((k) => ITEMS[k]?.geode),
    text: () => `Something is inside. ${smith()} at the Anvil in town cracks one open for ${CRACK_COST}g (9 am to 4 pm).` },
  { id: 'geodeTown', since: 1, title: 'The Anvil', when: (S, f) => S.map === 'town' && f.has((k) => ITEMS[k]?.geode) && S.time < 16 * 60,
    text: () => `${smith()} cracks your geodes here. Walk in and pick Crack one.`, aim: { map: 'town', tile: TILE.smithy } },
  { id: 'food', since: 1, title: 'You can eat this', when: (S, f) => f.gotAny((k) => f.energy(k) > 0), still: (S, f) => S.bag[f.food] > 0,
    text: (S, f) => `${ITEMS[f.food]?.name || 'It'} gives ${f.energy(f.food)} energy. Open the Bag${keyHint('bag')} and press Eat, or put it on a slot${keyHint('slot10')} and ${pressKey('use')}.` },
  { id: 'energy', since: 1, title: 'Energy', when: (S) => S.energy <= S.maxEnergy * 0.6,
    text: () => `Each swing of a tool uses some. Food gives it back; a night in bed fills it. Eat from the Bag${keyHint('bag')}.` },
  { id: 'tired', since: 1, title: 'Nearly out of energy', when: (S, f) => S.energy <= S.maxEnergy * 0.15 && !f.bestFood,   // v316: with food in the bag, eatNow says what to eat
    text: () => `At zero you cannot use tools. Eat something from the Bag${keyHint('bag')}, or go to bed.` },
  { id: 'ship', since: 1, title: 'Selling', when: (S, f) => f.gotAny((k) => CROPS[k] && ITEMS[k]) && !sold(S), still: (S, f) => f.has((k) => CROPS[k] && ITEMS[k]) && !sold(S),
    text: () => 'Drop crops in the shipping bin by your house. The money comes overnight.', aim: { map: 'farm', tile: TILE.shippingBin, route: true } },
  { id: 'craft', since: 1, title: 'Wood and stone', when: (S, f) => f.got('wood') || f.got('stone'), still: (S) => S.bag.wood > 0 || S.bag.stone > 0,
    text: () => `They build things: fences, chests, sprinklers, a furnace. Open Craft${keyHint('craft')} to see what you can make.` },
  { id: 'ore', since: 1, title: 'Ore', when: (S, f) => f.gotAny(isOre), still: (S, f) => f.has(isOre),
    text: () => `A furnace turns 5 ore and 1 coal into a bar. Craft one${keyHint('craft')}; bars upgrade your tools at the Anvil.` },
  { id: 'artifact', since: 1, title: 'An old find', when: (S, f) => f.gotAny((k) => ITEMS[k]?.artifact), still: (S, f) => f.has((k) => ITEMS[k]?.artifact),
    text: () => 'The museum in town takes finds like this, and rewards you as the collection grows.' },
  { id: 'late', since: 1, tonight: true, title: 'Getting late', when: (S) => S.time >= 22 * 60,
    text: () => 'Get to a bed before 2 am. After that the night wears at your sanity, and if it runs out you collapse.' },   // roadmap 138a
  // 138e: the first time you reach Shaken (sanity under 35), pointing home. since 1, as 'late' is: sanity is new to
  // every farm, veterans too, so no farm should have it marked seen before it has happened.
  { id: 'shaken', since: 1, title: 'Your mind is slipping', when: (S) => !!S.sanity?.shown && S.sanity.v < 35,
    text: () => `Shadows come for a tired mind. Go home: light slows them, sleep sends them off. Lamplighter's broth, a friend or your pet steadies you. More: Journal, Hints${keyHint('journal')}.`,
    aim: { map: 'farm', tile: TILE.houseDoor, route: true } },
  { id: 'hurt', since: 1, title: 'Health', when: (S) => S.hp < S.maxHp * 0.5,
    text: () => `Monsters hurt you. Food heals as well as giving energy${keyHint('bag')}. At zero you wake up at the clinic.` },
  { id: 'rain', since: 1, title: 'Rain', when: (S) => S.weather === 'rain' || S.weather === 'storm',
    text: () => 'Rain waters every crop outdoors today. No need for the can.' },
  { id: 'season', since: 1, title: 'The season ends soon', when: (S, f) => f.seasonLeft <= 4 && f.dying > 0,
    text: (S, f) => `${f.dying} of your crops will die when ${f.next} starts. Harvest what you can before then.` },
];
// v314 (roadmap 106): the quest board and tool upgrades. FIRST: the first upgrade of a tool (2,000g and 5 copper bars
// in Stardew's scale); its numbers are read from data/upgrades.js so the card never goes out of date.
const FIRST = UPGRADES.hoe.tiers[1], FIRST_BARS = Object.values(FIRST.needs)[0], FIRST_BAR = Object.keys(FIRST.needs)[0];
const isBar = (k) => /bar$/.test(k) && ITEMS[k]?.material !== false && UPGRADES.hoe.tiers.some((t) => t.needs?.[k]);
const upgraded = (S) => Object.values(S.upgrades || {}).some((n) => n > 0);
TIPS.push(
  { id: 'board', since: 2, title: 'The quest board', when: (S, f) => S.map === 'village' && S.day >= 2 && (S.quests || []).length > 0 && !f.guiding,
    text: () => `Neighbours pin requests here. Bring what one asks within ${QUEST.lasts} days: you are paid at once and they like you more.`, aim: { map: 'village', tile: TILE.questBoard } },
  { id: 'bars', since: 2, title: 'Bars', when: (S, f) => f.gotAny(isBar), still: (S, f) => f.has(isBar),
    text: () => `Bars make tools better at the Anvil in town: ${amount(FIRST_BAR, FIRST_BARS)} and ${fmtGold(FIRST.cost)} for a wide hoe, a bigger can, or a stronger axe or pickaxe.` },
  { id: 'upgrade', since: 2, title: 'A better tool', when: (S) => S.map === 'town' && !upgraded(S) && (S.bag[FIRST_BAR] || 0) >= FIRST_BARS && S.gold >= FIRST.cost && S.time < 16 * 60,
    text: () => `You can afford your first upgrade. ${SHOPS.smithy.keeper} at the Anvil does it while you wait.`, aim: { map: 'town', tile: TILE.smithy } },
);
// v315 (roadmap 107): the furnace, from the kit to the first bar. f.placed(kind): one is set down somewhere; aim
// { placed: kind }: the arrow at yours when you are on its map. The hint comes from MACHINES so it stays true.
const ORES = ['copper', 'iron', 'gold', 'umbrite'];
TIPS.push(
  { id: 'furnaceKit', since: 3, title: 'Your furnace', when: (S, f) => (S.kit?.furnace || 0) > 0 && !f.placed('furnace'),
    text: () => `It waits in your kit. Pick the kit${keyHint('slot7')}, face open farm grass and ${pressKey('use')} to set it down.` },
  { id: 'furnace', since: 3, title: 'Smelting', when: (S, f) => f.placed('furnace'),
    text: () => `Face the furnace, ${pressKey('use')} and pick Put in (${MACHINES.furnace.hint}). The bar is ready at once: pick Collect to take it.`, aim: { placed: 'furnace' } },
  { id: 'coal', since: 3, title: 'Coal', when: (S, f) => f.placed('furnace') && !(S.bag.coal > 0) && ORES.some((k) => (S.bag[k] || 0) >= 5),
    text: () => `Each bar takes 1 coal. Break stone in the Hollow (some hold coal), or buy it at the Anvil for ${fmtGold(COAL_COST)}.` },
);
// v316 (roadmap 108): food and the bin get guiding hands too. pulse: 'bag' makes the Bag button pulse, then that
// food's Eat button inside the Bag (and its hotbar item slot, if it sits on one) (ui/tips.js). route: the arrow also
// shows the way to the map from anywhere else (systems/wayfind.js).
TIPS.push(
  { id: 'eatNow', since: 4, title: 'Eat something', when: (S, f) => S.energy <= S.maxEnergy * 0.3 && !!f.bestFood,
    text: (S, f) => `You have ${ITEMS[f.bestFood].name.toLowerCase()} (+${f.energy(f.bestFood)} energy). Open the Bag${keyHint('bag')} and press Eat.`, pulse: 'bag', food: (S, f) => f.bestFood },
  { id: 'shipNow', since: 4, tonight: true, title: 'Sell before bed', when: (S, f) => S.time >= 17 * 60 && !(S.bin > 0) && f.has((k) => CROPS[k] && ITEMS[k]) && !f.guiding,
    text: () => 'You are carrying crops. Drop them in the shipping bin by your house tonight; the money comes in the morning.', aim: { map: 'farm', tile: TILE.shippingBin, route: true } },
);
export const TIPS_GEN = Math.max(...TIPS.map((t) => t.since));   // v319: the newest generation (G.S.tipsGen: the newest a farm was offered)
export const TIP_SHOW = 18;   // seconds a card stays up, unless dismissed sooner
