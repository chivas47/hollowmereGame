// Quest board in the village. Each morning a new request goes up if there is room; each lasts a few days.
// Delivering at the board pays gold at once and earns friendship with the neighbour who asked.
import { G, me } from '../core/game.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addPrompt } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { today, dateParts } from '../core/time.js';
import { CROPS, PRODUCE } from '../data/crops.js';
import { seedStock } from '../data/crafting.js';
import { FORAGE } from '../data/forage.js';
import { FISH } from '../data/fish.js';
import { ITEMS } from '../data/items.js';
import { NPCS } from '../data/npcs.js';
import { QUEST } from '../data/quests.js';
import { addPoints } from './npcs.js';
import { fmtGold } from '../core/format.js';
import { TILE } from '../data/tiles.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];

// 361: what a neighbour may ask for: only what can be in hand before the note comes down. A place still shut asks for
// nothing that lives there (REACH: a map or water not listed is open from the first day), and a crop is asked for only
// if it is in the bag, will be ripe in time, or can still be sown from the stall and grow.
const REACH = {
  grove: (S) => S.gates.log, railway: (S) => S.gates.rubble, sewer: (S) => S.gates.key,
  desert: (S) => S.restore?.done, island: (S) => S.boatFixed, cave: (S) => S.dusk?.door, shrine: () => false,
};
const reach = (place) => !place || !REACH[place] || !!REACH[place](G.S);
const nights = QUEST.lasts - 1;   // between the morning a note goes up and its last day
const seasonAfter = (n) => dateParts(G.S.day + n).season;
const sowable = (k) => seedStock(k) && CROPS[k].days <= nights && CROPS[k].seasons.includes(seasonAfter(CROPS[k].days));
// How many of a crop will be in hand by the last day, without buying seed.
function coming(k) {
  const S = G.S, left = (c) => Math.max(0, (c.need || CROPS[k].days) - c.age), ours = ({ crop: c }) => c && c.type === k && !c.dead && left(c) <= nights;
  const ripe = [...Object.values(S.greenSoil), ...Object.values(S.islandSoil)].filter(ours)   // no season withers these
    .concat([...Object.values(S.soil), ...Object.values(S.placed)].filter((b) => ours(b) && CROPS[k].seasons.includes(seasonAfter(left(b.crop)))));
  return (S.bag[k] || 0) + ripe.length * (CROPS[k].yield || 1);
}
const amount = (it) => (it.material ? Math.max(3, Math.min(25, Math.round(60 / it.sell))) : Math.max(1, Math.min(5, Math.round(150 / it.sell))));

// Items the player can reasonably get this season.
export function requestable() {
  const season = today().season, S = me(), stays = seasonAfter(1) === season;   // a season's last day asks for nothing that goes with it overnight
  const out = [
    ...Object.keys(PRODUCE).filter((k) => PRODUCE[k].seasons.includes(season) && (sowable(k) || coming(k) >= amount(ITEMS[k]))),
    ...Object.keys(FORAGE).filter((k) => stays && FORAGE[k].season === season && reach(FORAGE[k].area)),
    ...Object.keys(FISH).filter((k) => FISH[k].seasons.includes(season) && FISH[k].seasons.includes(seasonAfter(1)) && FISH[k].difficulty <= QUEST.maxFishDifficulty && reach(FISH[k].water) && reach(FISH[k].map)
      && (FISH[k].spot !== 'pot' || Object.keys(S.pots).length > 0) && !FISH[k].rain),
    'stone', 'copper',
  ];
  if (S.mineDeepest >= 6) out.push('iron');
  if (S.chickens.length) out.push('egg');
  if (S.animals.some((a) => a.kind === 'cow')) out.push('cowmilk');
  if (S.animals.some((a) => a.kind === 'goat')) out.push('goatmilk');
  return out;
}

function makeQuest() {
  const items = requestable(), taken = new Set(G.S.quests.map((q) => q.item));
  const free = items.filter((k) => !taken.has(k));
  if (!free.length) return null;
  const def = pick(NPCS.filter((d) => !d.noQuests)), liked = free.filter((k) => def.likes.includes(k) || def.loves.includes(k));
  const item = liked.length && Math.random() < 0.5 ? pick(liked) : pick(free), it = ITEMS[item], n = amount(it);
  const reward = Math.round((it.sell * n * QUEST.markup + QUEST.base) / 5) * 5;
  return { id: `${G.S.day}-${item}`, npc: def.id, item, n, reward, due: G.S.day + nights };
}

function post(count) {
  for (let i = 0; i < count && G.S.quests.length < QUEST.max; i++) {
    const q = makeQuest(); if (q) G.S.quests.push(q);
  }
}

on('day:start', (report) => {
  const before = G.S.quests.length;
  G.S.quests = G.S.quests.filter((q) => q.due >= G.S.day);
  report.questsExpired = before - G.S.quests.length;
  const had = G.S.quests.length;
  post(1); G.S.questDay = G.S.day;
  report.questsPosted = G.S.quests.length - had;
});
// A new farm (or a save from before the board existed) starts with two requests; reloading posts nothing.
on('game:loaded', () => { if (!G.S.questDay) { post(2); G.S.questDay = G.S.day; } });

export const canDeliver = (q) => G.S.bag[q.item] >= q.n;

export function deliver(id) {
  const S = me(), q = S.quests.find((x) => x.id === id);
  if (!q || !canDeliver(q)) return false;
  S.bag[q.item] -= q.n;
  S.gold += q.reward; emit('sfx', 'coin');
  addPoints(q.npc, QUEST.friendship);
  S.quests = S.quests.filter((x) => x !== q);
  S.questsDone = (S.questsDone || 0) + 1;
  notify(`Delivered. +${fmtGold(q.reward)} and ${NPCS.find((d) => d.id === q.npc).name} is grateful.`);
  emit('quest:done', q);   // v69: a prize ticket (systems/market.js)
  changed();
  return true;
}

addPrompt(USE.fixture, ({ tile, mapId }) => (mapId === 'village' && tile === TILE.questBoard ? 'Read the quest board' : null));   // 456
addInteraction(USE.fixture, ({ tile, mapId }) => {
  if (mapId !== 'village' || tile !== TILE.questBoard) return false;
  emit('ui:board');
  return true;
});
