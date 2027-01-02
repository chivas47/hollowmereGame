// Festivals in the village square, one per season (data/festivals.js).
// Contests take one item and judge it by sell value; the market sells festival-only goods.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { pay } from '../core/purse.js';
import { addInteraction, addLayer, addPrompt, addUpdater } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS, SOLID, MAZE } from '../data/maps.js';
import { CLOTHES } from '../data/clothing.js';
import { playerTile, placePlayer, mover, solidAt } from './world.js';
import { everyoneOn } from './partner.js';
import { NPCS } from '../data/npcs.js';
import { PRODUCTS } from '../data/products.js';
import { ARTISAN } from '../data/artisan.js';
import { FRUIT } from '../data/trees.js';
import { DISHES } from '../data/cooking.js';
import { TRASH } from '../data/angling.js';
import { addPoints, giftTier, hasMet, hearts } from './npcs.js';
import { CANDIDATES } from '../data/romance.js';
import { GIFT_POINTS } from '../data/gifts.js';
import { keep } from './keepsakes.js';
import { today, dateParts, fmtTime } from '../core/time.js';
import { PRODUCE } from '../data/crops.js';
import { FORAGE } from '../data/forage.js';
import { FISH } from '../data/fish.js';
import { MINERALS } from '../data/minerals.js';
import { ITEMS } from '../data/items.js';
import { FESTIVALS, hoursOf, festivalOn, openAt, entryKey } from '../data/festivals.js';
import { onBuilding } from '../render/buildings.js';
import { drawBunting } from '../render/sprites.js';
import { behindPiece } from './festivalSet.js';
import { drawPole, drawHuntEgg, HUNT_EGGS } from '../render/festivalSet.js';
import { takeBest, unitValue, counts, addItem } from './quality.js';
import { QUALITY } from '../data/quality.js';
import { keyHint } from '../core/controls.js';
import { fmtGold, an } from '../core/format.js';
import { TILE } from '../data/tiles.js';

const ACCEPTS = {
  produce: (k) => k in PRODUCE || k in FORAGE,
  crop: (k) => k in PRODUCE,
  fish: (k) => k in FISH,
  food: (k) => k in PRODUCE || k in FORAGE || k in FISH || k in PRODUCTS || k in ARTISAN || k in FRUIT || (k in DISHES && DISHES[k].from !== 'clinic') || k in TRASH,   // v55: the potluck
};
export const ACCEPT_TEXT = { produce: 'a fresh crop or forage item', crop: 'a crop', fish: 'a fish' };

export const festivalToday = () => festivalOn(today());
export const festivalOpen = () => openAt(festivalToday(), G.S.time);
export const hoursText = (f = festivalToday()) => `${fmtTime(hoursOf(f).from)} to ${fmtTime(hoursOf(f).to)}`;
export const entry = (f) => G.S.festivals[entryKey(f, today().year)] || null;

// The next festival from today (today counts), and how many days away it is.
export function nextFestival() {
  for (let i = 0; i < 112; i++) {
    const f = festivalOn(dateParts(G.S.day + i));
    if (f) return { f, inDays: i };
  }
  return null;
}

export const contestItems = (f) => Object.keys(G.S.bag).filter((k) => G.S.bag[k] > 0 && ACCEPTS[f.accepts](k));

export function enterContest(item) {
  const f = festivalToday();
  if (!f || f.kind !== 'contest' || !festivalOpen() || entry(f) || !(G.S.bag[item] > 0) || !ACCEPTS[f.accepts](item)) return null;
  const tier = takeBest(item), score = unitValue(item, tier), rank = f.ranks.find((rk) => score >= rk.min);
  G.S.gold += rank.gold;
  G.S.festivals[entryKey(f, today().year)] = { item, rank: rank.label, quality: QUALITY[tier].name };
  changed();
  return { item, rank, score };
}

// 180i: a look from a stall you already have (a style card or a piece of clothing).
export const stallOwned = (it, S = me()) => !!((it.style && S.looksOwned?.includes(it.style)) || (it.wear && S.wardrobe?.[it.wear]));
export function buyStall(key) {
  const f = festivalToday(), S = me(), it = f?.stall?.find((s) => s.key === key);
  if (!it || !festivalOpen() || S.gold < it.cost) return false;
  if (it.energy && S.energy >= S.maxEnergy) { notify('You are not tired enough to need cider.'); return false; }
  if (it.once && S.wish[it.once]) { notify('The stall has no more of those.'); return false; }
  if (stallOwned(it, S)) { notify('You already have that.'); return false; }   // 180i: a look, once
  pay(it.cost);
  if (it.style) { S.looksOwned.push(it.style); notify(`Bought the ${it.label.toLowerCase()}. Esme can cut it at her mirror on the east road.`); changed(); return true; }
  if (it.wear) { S.wardrobe[it.wear] = true; notify(`Bought the ${it.label.toLowerCase()}. It is in your wardrobe.`); changed(); return true; }
  if (it.placeable) S.kit[it.key]++;
  if (it.seeds) S.seeds[it.seeds] = (S.seeds[it.seeds] || 0) + (it.pack || 1);   // v335: a festival's seeds
  if (it.energy) S.energy = Math.min(S.maxEnergy, S.energy + it.energy);
  if (it.item) { addItem(it.item); if (it.once) S.wish[it.once] = true; }   // v35: the wishfruit
  notify(it.seeds ? `Bought ${it.label.toLowerCase()}. They are in your seed slot.` : it.placeable ? `Bought ${an(it.label.toLowerCase())}. Place it on the farm from slot 7.` : it.item ? `Bought the ${it.label.toLowerCase()}. It is in your bag.` : `You drink the ${it.label.toLowerCase()}. Warmth spreads to your fingers.`);
  changed();
  return true;
}

on('day:start', (report) => {
  const f = festivalToday();
  if (f) report.festival = f;
  else {
    const n = nextFestival();
    if (n && n.inDays <= 3) report.festivalSoon = n;
  }
});

addInteraction(USE.fixture, ({ tile, mapId }) => {
  if (mapId !== 'village' || tile !== TILE.festivalTable) return false;
  const f = festivalToday();
  if (f && festivalOpen()) { emit('ui:festival', f); return true; }
  if (f) { notify(`The ${f.name} runs ${hoursText()}.`); return true; }
  const n = nextFestival();
  notify(n ? `The festival table. Next: the ${n.f.name} on ${n.f.season} ${n.f.day}.` : 'The festival table.');
  return true;
});

// 456: what Use does at the table, as the other fixtures say it.
addPrompt(USE.fixture, ({ tile, mapId }) => (mapId !== 'village' || tile !== TILE.festivalTable ? null : festivalOpen() ? `Join the ${festivalToday().name}` : 'Look at the festival table'));

// Decorations on festival days.
const COLORS = { grangefair: ['#d9644a', '#e9b44c', '#86b86a'], ribbondance: ['#e2707a', '#69aedb', '#f4e3a0'], longnight: ['#e9b44c', '#c0443a', '#f4ead2'], mazenight: ['#e8862a', '#5a3a5a', '#e9b44c'], potluck: ['#e8862a', '#86b86a', '#f4ead2'], egghunt: ['#f2a0c0', '#9fd8f0', '#f4e3a0'], blossom: ['#f4ead2', '#e2707a', '#e9b44c'], catch: ['#69aedb', '#f4ead2', '#86b86a'], weighin: ['#e8862a', '#d9644a', '#e9b44c'], frostlight: ['#ffd98a', '#cfe3ee', '#e2707a'] };
onBuilding((o) => o.art === 'fountain' && festivalToday()?.kind === 'dance', (c, o, X, Y) => {   // v58: the ribbon pole beside the fountain, its ribbons swaying out to the dancers
  drawPole(c, X - 8, Y + 32, performance.now() / 1000, COLORS[festivalToday().key]);
});
addLayer(30, (c) => {
  if (mapNow() !== 'village') return;
  const f = festivalToday(); if (!f) return;
  drawBunting(c, 8 * T, 16 * T, 6 * T - 6, COLORS[f.key]);
  drawBunting(c, 8 * T, 16 * T, 11 * T + 2, COLORS[f.key]);
});

// ---- v54: the egg hunt ----
// hunt: the hunt under way (eggs on village tiles, seconds left, eggs found), or off.
export const hunt = { on: false, t: 0, found: 0, eggs: [] };
// 457: on for the farmer on this map: the count takes the top of the field and tips and the guide wait (ui/goal.js, tips.js).
export const hunting = (map = mapNow()) => hunt.on && map === 'village';
// Where an egg may lie: open ground a hunter can walk to from where they stand (457), in sight.
function huntSpots({ tx, ty }) {
  const g = MAPS.village.grid, w = g[0].length, met = new Set([tx + ty * w]), way = [[tx, ty]];
  for (const [x, y] of way) for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {   // way grows as it goes
    const k = a + b * w;
    if (a < 1 || b < 1 || a >= w - 1 || b >= g.length - 1 || met.has(k) || SOLID.has(g[b][a]) || solidAt(a * T + T / 2, b * T + T / 2, 'village')) continue;
    met.add(k); way.push([a, b]);
  }
  return way.filter(([x, y]) => g[y][x] !== TILE.exit && !behindPiece(x, y));
}
export function startHunt(rand = Math.random) {
  const f = festivalToday();
  if (!f || f.kind !== 'hunt' || !festivalOpen() || entry(f) || hunt.on || mapNow() !== 'village') return false;
  const here = playerTile(), spots = huntSpots(here), eggs = [];
  while (eggs.length < f.hunt.eggs && spots.length) {
    const [x, y] = spots.splice(Math.floor(rand() * spots.length), 1)[0];
    if (Math.abs(x - here.tx) + Math.abs(y - here.ty) > 2) eggs.push({ x, y, c: eggs.length % HUNT_EGGS });
  }
  Object.assign(hunt, { on: true, t: f.hunt.seconds, found: 0, eggs });
  changed();
  notify(`Go! Find ${f.hunt.need} eggs in ${f.hunt.seconds} seconds.`);
  return true;
}
export function endHunt() {
  const f = festivalToday(), S = me();
  if (!hunt.on) return null;
  hunt.on = false;
  const won = hunt.found >= f.hunt.need;
  let prize = null;
  if (won && !S.wardrobe[f.hunt.prize]) { S.wardrobe[f.hunt.prize] = true; prize = CLOTHES[f.hunt.prize].name; }
  else if (won) { S.gold += f.hunt.gold; prize = `${fmtGold(f.hunt.gold)}`; }
  S.festivals[entryKey(f, today().year)] = { found: hunt.found, won };
  hunt.eggs = [];
  const say = () => emit('ui:message', { title: won ? 'You won the egg hunt!' : 'Time!', text: won ? `You found ${hunt.found} eggs. The prize: ${prize}.${prize === CLOTHES[f.hunt.prize].name ? ` Wear it from the bag${keyHint('bag')}.` : ''}` : `You found ${hunt.found} of the ${f.hunt.need} eggs needed. Maybe next year.` });
  if (!everyoneOn('village', say)) say();   // 448: each hunter hears it, in their own half
  changed();
  return { found: hunt.found, won, prize };
}
addUpdater((dt) => {
  if (!hunt.on || G.paused) return;
  hunt.t -= dt;
  const here = everyoneOn('village', () => {   // 448: whoever is in the square hunts, for one count
    const p = playerTile(), i = hunt.eggs.findIndex((e) => e.x === p.tx && e.y === p.ty);
    if (i >= 0) { hunt.eggs.splice(i, 1); hunt.found++; emit('sfx', 'pickup'); }
  });
  if (!here || hunt.t <= 0 || !hunt.eggs.length) endHunt();
});
addLayer(31, (c) => { if (hunting()) hunt.eggs.forEach((e) => drawHuntEgg(c, e.c, e.x * T, e.y * T, performance.now() / 1000 + e.x)); });   // 457: painted; their count is ui/goal.js
on('day:start', () => { hunt.on = false; hunt.eggs = []; });

// ---- v55: the potluck soup ----
export const potItems = () => Object.keys(G.S.bag).filter((k) => G.S.bag[k] > 0 && ACCEPTS.food(k));
export function potVerdict(item, tier = 0) {
  const f = festivalToday();
  if (item in TRASH) return { ...f.pot.gross, score: 0 };
  const score = unitValue(item, tier);
  return { ...f.pot.tiers.find((t) => score >= t.min), score };
}
export function addToPot(item) {
  const f = festivalToday(), S = me();
  if (!f || f.kind !== 'pot' || !festivalOpen() || entry(f) || !(S.bag[item] > 0) || !ACCEPTS.food(item)) return null;
  const tier = takeBest(item), v = potVerdict(item, tier);
  for (const d of NPCS) if (!d.noFestival) addPoints(d.id, v.pts);
  S.festivals[entryKey(f, today().year)] = { item, label: v.label, pts: v.pts };
  changed();
  return v;
}

// ---- v56: maze night ----
export function enterMaze() {
  const f = festivalToday();
  if (!f || f.kind !== 'maze' || !festivalOpen()) return false;
  placePlayer('maze', MAZE.start.x, MAZE.start.y, 'up');
  emit('map:changed', 'maze');
  notify('The hedges close in behind you. Somewhere ahead, something glints.');
  return true;
}
export function openMazeChest() {
  const f = festivalToday(), S = me();
  if (!f || f.kind !== 'maze' || !festivalOpen()) { notify('The chest is locked until next Maze Night.'); return null; }
  if (entry(f)) { notify('The chest is empty. You already found this year\'s prize.'); return null; }
  S.festivals[entryKey(f, today().year)] = { prize: f.maze.prize };
  addItem(f.maze.prize);
  emit('sfx', 'pickup');
  emit('ui:message', { title: 'The heart of the maze', text: `Inside the chest, wrapped in straw: ${an(ITEMS[f.maze.prize].name.toLowerCase())}. Everyone in the valley would love one.` });
  changed();
  return f.maze.prize;
}
addPrompt(USE.fixture, ({ tile, mapId }) => (mapId === 'maze' && tile === TILE.chest ? 'Open the chest' : null));   // 456
addInteraction(USE.fixture, ({ tile, mapId }) => {
  if (mapId !== 'maze' || tile !== TILE.chest) return false;
  openMazeChest();
  return true;
});
// Out of the maze when it shuts.
addUpdater(() => {
  if (festivalOpen()) return;
  everyoneOn('maze', () => { placePlayer('village', mover() === 'p2' ? 14 : 13, 13, 'up'); emit('map:changed', 'village'); notify('The lanterns go out. Maze Night is over.'); });   // 448: both of you
});

// ---- v57: the gift exchange ----
// G.S.secretFriend = { year, id }: chosen when the reveal day comes (or on the feast day itself, for a save that
// slept past it), from the villagers who come to festivals.
const exchangeFestival = () => festivalOn({ season: 'Winter', d: 25 }) || null;
function pickFriend(year) {
  const pool = NPCS.filter((d) => !d.noFestival && d.id !== G.S.spouse);
  return pool[(year * 7 + 3) % pool.length].id;
}
export function secretFriend() {
  const S = me(), y = today().year, f = exchangeFestival();
  if (!f) return null;
  if (S.secretFriend?.year !== y) S.secretFriend = { year: y, id: pickFriend(y) };
  return S.secretFriend.id;
}
// 456: your secret friend from the day you are told until you have given the gift: { f, id, name, day } (day: the feast's),
// for the Journal and the board's calendar; null the rest of the year.
export function giftDue() {
  const d = today(), f = exchangeFestival();
  if (!f || d.season !== f.season || d.d < f.exchange.reveal || d.d > f.day || entry(f)) return null;
  const id = secretFriend();
  return { f, id, name: NPCS.find((n) => n.id === id).name, day: G.S.day + f.day - d.d };
}
on('day:start', () => {
  const d = today(), f = exchangeFestival();
  if (!f || d.season !== f.season || d.d !== f.exchange.reveal) return;
  const id = secretFriend();
  notify(`A note slipped under your door: your secret friend for the ${f.name} is ${NPCS.find((n) => n.id === id).name}. Bring them a gift on ${f.season} ${f.day}.`);
});
export function giveExchange(item) {
  const f = festivalToday(), S = me();
  if (!f || f.kind !== 'exchange' || !festivalOpen() || entry(f) || !(S.bag[item] > 0)) return null;
  const id = secretFriend(), def = NPCS.find((n) => n.id === id);
  S.bag[item]--;
  const tier = giftTier(def, item), pts = GIFT_POINTS[tier] * f.exchange.mult;
  addPoints(id, pts);
  keep(id, item, tier);   // 232
  const back = f.exchange.presents[(today().year * 5 + S.day) % f.exchange.presents.length];
  addItem(back);
  S.festivals[entryKey(f, today().year)] = { to: id, item, tier, got: back };
  changed();
  return { to: def.name, tier, pts, got: back };
}

// ---- v58: the ribbon dance ----
// G.S.festivals[key-year] = { with, refused: [] }: a partner once one says yes; who said no this year.
// A spouse is the only one you can ask; otherwise any candidate you have met.
export const danceAsk = () => (G.S.spouse ? [G.S.spouse] : CANDIDATES.filter((id) => hasMet(G.S.npcs[id])));
export function askDance(id) {
  const f = festivalToday(), S = me();
  if (!f || f.kind !== 'dance' || !festivalOpen() || !danceAsk().includes(id)) return null;
  const e = S.festivals[entryKey(f, today().year)] || (S.festivals[entryKey(f, today().year)] = { with: null, refused: [] });
  if (e.with || e.refused.includes(id)) return null;
  const st = S.npcs[id], yes = id === S.spouse || st.dating || hearts(st) >= f.dance.hearts;
  if (!yes) { e.refused.push(id); changed(); return { yes: false, id }; }
  e.with = id;
  addPoints(id, f.dance.pts);
  return { yes: true, id };
}

// ---- v59: the grange fair ----
// The kind of an item, for the variety score (Stardew's eight grange categories).
export function grangeKind(k) {
  if (k in PRODUCE) return 'crop';
  if (k in FRUIT) return 'fruit';
  if (k in FORAGE) return 'forage';
  if (k in FISH) return 'fish';
  if (k in PRODUCTS) return 'animal';
  if (k in ARTISAN) return 'artisan';
  if (k in DISHES && DISHES[k].from !== 'clinic') return 'dish';
  if (MINERALS[k]?.gem) return 'mineral';
  return null;
}
export const grangeItems = () => Object.keys(G.S.bag).filter((k) => G.S.bag[k] > 0 && grangeKind(k));
export const bestTier = (k) => { const c = counts(k); let t = 3; while (t > 0 && !c[t]) t--; return t; };
// Score for a list of item keys (each shown at its best quality on hand).
export function grangeScore(list, f = festivalToday()) {
  const g = f.grange;
  let score = g.base + g.empty * -Math.max(0, g.slots - list.length);
  for (const k of list) {
    const t = bestTier(k), v = unitValue(k, t);
    score += g.quality[t] + (g.price.find(([min]) => v >= min)?.[1] || 0);
  }
  score += g.perKind * Math.min(g.kinds, new Set(list.map(grangeKind)).size);
  return Math.max(0, score);
}
export function judgeGrange(list) {
  const f = festivalToday(), S = me();
  if (!f || f.kind !== 'grange' || !festivalOpen() || entry(f)) return null;
  const items = [...new Set(list)].filter((k) => S.bag[k] > 0 && grangeKind(k)).slice(0, f.grange.slots);
  const score = grangeScore(items, f), rank = f.grange.ranks.find((rk) => score >= rk.min);
  S.gold += rank.gold;
  S.festivals[entryKey(f, today().year)] = { items, score, rank: rank.label, gold: rank.gold };
  changed();
  return { score, rank };
}

// 459: what you did at a festival, in a few words for the Journal: a G.S.festivals entry by its key ('potluck-2'), or null.
const npcOf = (id) => NPCS.find((n) => n.id === id)?.name;
const RESULTS = {
  hunt: (v) => `${v.found} egg${v.found === 1 ? '' : 's'} found${v.won ? ', and won' : ''}`,
  pot: (v) => `${ITEMS[v.item]?.name.toLowerCase() || 'something'} in the soup, ${v.label.toLowerCase()}`,
  dance: (v) => (npcOf(v.with) ? `danced with ${npcOf(v.with)}` : null),
  maze: () => 'the chest at its heart',
  exchange: (v) => (npcOf(v.to) ? `a gift for ${npcOf(v.to)}` : null),
};
export function festivalResult(key, v) {
  const f = FESTIVALS.find((x) => key.startsWith(`${x.key}-`));
  if (!f || !v) return null;
  const show = key.startsWith(`${f.key}-show-`), said = v.rank ? v.rank.toLowerCase() : show ? null : RESULTS[f.kind]?.(v);
  return said ? `${f.name}${show ? `, ${v.name}` : ''}: ${said}` : null;
}
