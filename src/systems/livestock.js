// Livestock rules shared by the coop and the barn (v28): building levels and room, buying and hatching
// animals, friendship, grazing, products every so many nights, product quality and the rarer deluxe products.
// The coop keeps its animals in G.S.chickens and its products in G.S.coopGoods; the barn uses G.S.animals
// and G.S.barnGoods. goodsTier[item] = [plain, fine, prime, heirloom] counts of what waits, rolled when made.
import { G, me } from '../core/game.js';
import { on, emit, changed, notify } from '../core/events.js';
import { today } from '../core/time.js';
import { COOP, BARN, AUTOPETTER } from '../data/upgrades.js';
import { WEATHER } from '../data/weather.js';
import { VENUES, venueMap } from '../data/venues.js';
import { T } from '../core/constants.js';
import { affordable } from './upgrades.js';
import { addItem, rollSkillQuality } from './quality.js';
import { skillLevel } from './skills.js';
import { has } from './professions.js';
import { solidAt } from './world.js';
import { roll } from './beastLife.js';
import { TEMPERAMENTS, TEMPER_KEYS, SHY_TRUSTS } from '../data/temperament.js';   // 146
import { An, an } from '../core/format.js';
import { counted } from '../data/items.js';   // 420

export const HOMES = {
  coop: { def: COOP, list: () => G.S.chickens, goods: () => G.S.coopGoods, food: 'feed', place: 'coop' },
  barn: { def: BARN, list: () => G.S.animals, goods: () => G.S.barnGoods, food: 'hay', place: 'barn' },
};
export const homeOf = (kind) => (COOP.animals[kind] ? 'coop' : 'barn');
export const animalDef = (kind) => COOP.animals[kind] || BARN.animals[kind];
export const kindOf = (a) => a.kind || 'chicken';   // chickens from before v28 have no kind
export const level = (home) => G.S.levels[home] || 0;
export const room = (home) => HOMES[home].def.levels[level(home)].room;
export const hearts = (a) => Math.floor((a.love || 0) / 200);   // 0 to 5, like Stardew's animal hearts

// 137e: Stardew keeps animals in on rainy days and all winter. They wander their building's floor instead of the yard
// (and are petted there); the night rules already treated those days as indoors (no grazing, no truffles).
export const indoorsToday = () => today().season === 'Winter' || !!WEATHER[G.S.weather]?.waters;
// Where a home's animals are today: the map, and the tiles they may stand on. Indoors: the floor plan's open floor,
// not the tile inside the door, so nobody blocks the way out.
const pens = new Map();   // worked out once per home, place and yard position: the updaters ask every frame
export function penOf(home) {
  const inside = indoorsToday(), y = HOMES[home].def.yard, key = `${home}:${inside}:${y.x0},${y.y0},${y.x1},${y.y1}`;
  if (!pens.has(key)) pens.set(key, makePen(home, inside));
  return pens.get(key);
}
function makePen(home, inside) {
  if (!inside) { const y = HOMES[home].def.yard, tiles = []; for (let ty = y.y0; ty <= y.y1; ty++) for (let tx = y.x0; tx <= y.x1; tx++) tiles.push([tx, ty]); return { map: 'farm', tiles, yard: y }; }
  const plan = VENUES[home].plan, door = plan.findIndex((row) => row.includes('E')), dx = plan[door].indexOf('E'), tiles = [];
  plan.forEach((row, ty) => [...row].forEach((ch, tx) => { if (ch === '.' && !(tx === dx && ty === door - 1)) tiles.push([tx, ty]); }));
  return { map: venueMap(home), tiles };
}
// The yard keeps its old spread (anywhere between its corners); a floor picks one of its open tiles.
export const penPoint = (pen) => {
  if (pen.yard) return { x: (pen.yard.x0 + Math.random() * (pen.yard.x1 - pen.yard.x0)) * T + 8, y: (pen.yard.y0 + Math.random() * (pen.yard.y1 - pen.yard.y0)) * T + 12 };
  const [tx, ty] = pen.tiles[Math.floor(Math.random() * pen.tiles.length)]; return { x: tx * T + 8, y: ty * T + 12 };
};

// The animal standing on a tile, one not yet petted today first: indoors they stand close, and an animal already
// content must not hide the one beside it.
export function pick(spots, list, tx, ty) {
  const on = spots.map((a, i) => i).filter((i) => Math.floor(spots[i].x / T) === tx && Math.floor((spots[i].y - 2) / T) === ty);
  return on.find((i) => list[i] && !handPetted(list[i])) ?? on[0] ?? -1;
}

// Stardew: petting gives 15 friendship; a day without it loses 10 - friendship / 200.
export const LOVE = { pet: 15, hungry: 20, max: 1000, deluxeFrom: 200 };

// Why an animal of this kind cannot move in now, or null when it can.
export function noRoom(kind) {
  const home = homeOf(kind), H = HOMES[home], def = animalDef(kind);
  if (G.S.built[H.place] !== true) return `You need ${an(H.place)} first.`;
  if (level(home) < def.level) return `${An(def.name.toLowerCase())} needs ${an(H.def.levels[def.level].label.toLowerCase())}.`;
  if (H.list().length >= room(home)) return `The ${H.def.levels[level(home)].label.toLowerCase()} is full.`;
  return null;
}

// Moves a new animal in (bought or hatched). Returns its name, or null with the reason shown.
export function adopt(kind, love = 0) {
  const why = noRoom(kind);
  if (why) { notify(why); return null; }
  const H = HOMES[homeOf(kind)], def = animalDef(kind), list = H.list();
  const taken = new Set(list.map((a) => a.name));
  const name = def.names.find((n) => !taken.has(n)) || `${def.name} ${list.length + 1}`;
  list.push({ kind, name, pet: 0, love, days: 0 });
  changed();
  return name;
}

export function buyLivestock(kind) {
  const def = animalDef(kind);
  if (!def || def.hatched || G.S.gold < def.cost || noRoom(kind)) return null;
  G.S.gold -= def.cost;
  return adopt(kind);
}

// Building upgrades at Bram's workbench, built overnight like the buildings themselves.
export const nextLevel = (home) => HOMES[home].def.levels[level(home) + 1] || null;
export function orderLevel(home) {
  const S = me(), next = nextLevel(home);
  if (!next || S.built[HOMES[home].place] !== true || S.levelUp[home] || !affordable(next.cost, next.needs)) return false;
  S.gold -= next.cost;
  Object.entries(next.needs).forEach(([k, n]) => { S.bag[k] -= n; });
  S.levelUp[home] = true;
  notify(`Bram will build the ${next.label.toLowerCase()} tonight.`);
  changed();
  return true;
}
on('day:start', (report) => {
  for (const home of Object.keys(HOMES)) {
    if (!G.S.levelUp[home]) continue;
    G.S.levelUp[home] = false;
    G.S.levels[home] = level(home) + 1;
    const label = HOMES[home].def.levels[level(home)].label.toLowerCase();
    report.built = report.built ? `${report.built} and ${label}` : label;
  }
});

// Pail and shears, bought once at the barn.
export function buyTool(k) {
  const t = BARN.tools[k];
  if (!t || G.S.ranch[k] || G.S.gold < t.cost) return false;
  G.S.gold -= t.cost; G.S.ranch[k] = true;
  emit('sfx', 'coin');
  changed();
  return true;
}

// What a pet by hand gives this animal (v34: twice with the coopkeeper or shepherd profession).
const fullPet = (a) => Math.round(petGain(a) * ((homeOf(kindOf(a)) === 'coop' ? has('coopkeeper') : has('shepherd')) ? 2 : 1));
const autoShare = (a) => Math.round(fullPet(a) * AUTOPETTER.share);
// 149: whether you petted it yourself today (the auto-petter's morning pet does not count: you may still pet it).
export const handPetted = (a) => a.pet === G.S.day && a.auto !== G.S.day;
export function pet(a) {
  const got = a.auto === G.S.day ? autoShare(a) : 0;   // 149: after the auto-petter, the rest of a pet
  a.pet = G.S.day; a.auto = 0;
  a.love = Math.min(LOVE.max, (a.love || 0) + fullPet(a) - got);
}

// 149: the auto-petters. Owned per building (G.S.ranch.autopetCoop, autopetBarn), each morning they pet every animal
// inside that is not yet petted: it counts as petted for its product and gives half a pet's friendship.
export const hasAutoPetter = (home, S = me()) => !!S.ranch[AUTOPETTER[home].key];
export function autoPet(home, S = me()) {
  let n = 0;
  for (const a of HOMES[home].list()) {
    if (a.pet === S.day) continue;
    a.pet = S.day; a.auto = S.day; a.love = Math.min(LOVE.max, (a.love || 0) + autoShare(a)); n++;
  }
  return n;
}
on('day:start', () => { for (const home of Object.keys(HOMES)) if (G.S.built[home] === true && hasAutoPetter(home)) autoPet(home); });
// Buys a building's auto-petter. The building must stand. Returns whether it was bought.
export function buyAutoPetter(home) {
  const S = me(), d = AUTOPETTER[home];
  if (!d || S.built[home] !== true || hasAutoPetter(home) || S.gold < AUTOPETTER.cost) return false;
  S.gold -= AUTOPETTER.cost; S.ranch[d.key] = true;
  emit('sfx', 'coin');
  changed();
  return true;
}

// 146: an animal's temperament (data/temperament.js), from its kind and name, the same every day and on every load.
export function temperOf(a) {
  let h = 2166136261; for (const ch of `${kindOf(a)}:${a.name}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return TEMPER_KEYS[(h >>> 0) % TEMPER_KEYS.length];
}
// What one pet gives this animal now: its temperament's share until it trusts you, then Stardew's 15.
export const petGain = (a) => { const t = TEMPERAMENTS[temperOf(a)]; return (a.love || 0) < t.until ? LOVE.pet * t.pet : LOVE.pet; };
// How it wanders: the pause scale, and whether it goes toward you (1), away (-1) or neither (0).
export function wander(a) {
  const t = TEMPERAMENTS[temperOf(a)];
  return { wait: t.wait, near: t.near < 0 && (a.love || 0) >= SHY_TRUSTS ? 0 : t.near };
}
// A wander target for a pen: toward or away from the farmer when the temperament says so (the best of a few tries).
export function wanderPoint(pen, near, px, py) {
  if (!near) return penPoint(pen);
  let best = null, bestD = 0;
  for (let i = 0; i < 4; i++) { const p = penPoint(pen), d = Math.hypot(p.x - px, p.y - py) * -near; if (!best || d > bestD) { best = p; bestD = d; } }
  return best;
}
// 318: room to itself: the first of a few places in its pen that is clear of where the others stand or are going, or the
// clearest. Out of doors they also stray onto the open grass just below the yard (looks only: the night's grazing keeps
// to the yard). first: what the game's dice picked; the rest are its own (systems/beastLife.js roll), so a seeded run
// keeps its luck. A place chosen for its temperament stays as it is.
const APART = 28, STRAY = 3, TRIES = 14, CLOSE = 16;   // CLOSE: nearer than this after all its tries, it looks at every tile
function strayTiles(pen, a) {
  const y = pen.yard, out = [];
  if (!y) return out;
  for (let ty = y.y1 + 1; ty <= y.y1 + STRAY; ty++) for (let tx = y.x0; tx <= y.x1; tx++) if (!G.S.soil[`${tx},${ty}`] && clearWay(a, tx * T + 8, ty * T + 12)) out.push([tx, ty]);
  return out;
}
function clearWay(a, x, y) {
  const n = Math.ceil(Math.hypot(x - a.x, y - a.y) / 8);
  for (let i = 0; i <= n; i++) if (solidAt(a.x + (x - a.x) * (i / (n || 1)), a.y + (y - a.y) * (i / (n || 1)) - 2, 'farm')) return false;
  return true;
}
export function apart(pen, first, a, others) {
  const gap = (p) => others.reduce((m, o) => (o === a ? m : Math.min(m, Math.hypot(o.tx - p.x, (o.ty - p.y) * 1.5), Math.hypot(o.x - p.x, (o.y - p.y) * 1.5))), Infinity);
  let best = first, room = gap(first), tiles = null;
  for (let i = 0; i < TRIES && room < APART; i++) {
    tiles ||= [...pen.tiles, ...strayTiles(pen, a)];
    const [tx, ty] = tiles[Math.floor(roll(a.life) * tiles.length)], p = { x: tx * T + 4 + roll(a.life) * 8, y: ty * T + 9 + roll(a.life) * 5 }, g = gap(p);
    if (g > room) { best = p; room = g; }
  }
  if (room < CLOSE) for (const [tx, ty] of tiles) {
    const p = { x: tx * T + 8, y: ty * T + 12 }, g = gap(p);
    if (g > room) { best = p; room = g; }
  }
  return best;
}
export const pettedNote = (a) => `${a.name} ${TEMPERAMENTS[temperOf(a)].petted}`;

// ---- Overnight ----
const inYard = (x, y, yd) => x >= yd.x0 && x <= yd.x1 && y >= yd.y0 && y <= yd.y1;
const grassIn = (yard) => Object.keys(G.S.debris || {}).filter((k) => {
  if (G.S.debris[k].kind !== 'grass') return false;
  const [x, y] = k.split(',').map(Number);
  return inYard(x, y, yard);
});

// Stardew's produce quality: chance = friendship / 1000 - (1 - mood / 225); half of it is prime.
function rollTier(a, mood) {
  const chance = (a.love || 0) / 1000 - (1 - mood / 225), r = Math.random();
  const byLove = r < chance / 2 ? 2 : r < chance ? 1 : 0;
  return Math.min(3, Math.max(byLove, rollSkillQuality(skillLevel('ranching'))) + (G.S.mastery.claimed.includes('ranching') ? 1 : 0));   // v40: ranching mastery
}
function store(goods, item, tier) {
  goods[item] = (goods[item] || 0) + 1;
  const t = (G.S.goodsTier[item] ||= [0, 0, 0, 0]);
  t[tier]++;
}

// One night for one building. Returns { made: { item: n }, hungry, grazed, noTool }.
export function night(home) {
  const S = me(), H = HOMES[home], out = { made: {}, hungry: 0, grazed: 0, noTool: null };
  const outside = !indoorsToday();
  const grass = outside ? grassIn(H.def.yard) : [];
  for (const a of H.list()) {
    const def = animalDef(kindOf(a)), petted = a.pet === S.day;
    let fed = false, grazed = false;
    if (grass.length) { delete S.debris[grass.splice(Math.floor(Math.random() * grass.length), 1)[0]]; fed = grazed = true; out.grazed++; }
    else if (S[H.food] > 0) { S[H.food]--; fed = true; }
    let love = a.love || 0;
    if (!petted && !has('nurturer')) love -= Math.max(0, Math.floor(10 - love / 200));
    if (!fed) { love -= LOVE.hungry; out.hungry++; }
    a.love = Math.max(0, Math.min(LOVE.max, love));
    if (!fed) continue;
    const mood = Math.min(255, (petted ? 200 : 100) + (grazed ? 40 : 0));
    a.days = (a.days || 0) + 1;
    const every = kindOf(a) === 'sheep' && has('shepherd') ? 2 : def.every;   // v34: shepherd
    if (a.days < every || !petted) continue;
    if (def.tool && !S.ranch[def.tool]) { out.noTool = def.tool; continue; }
    if (def.outdoors && !outside) continue;
    a.days = 0;
    const deluxe = def.deluxe && a.love >= LOVE.deluxeFrom && Math.random() < (a.love + mood) / 5000;
    const item = deluxe ? def.deluxe : def.product;
    store(H.goods(), item, rollTier(a, mood));
    out.made[item] = (out.made[item] || 0) + 1;
  }
  return out;
}

// Moves everything waiting in a building into the bag, at the quality it was made. Returns "n Item" strings.
export function collect(home) {
  const S = me(), goods = HOMES[home].goods(), got = [];
  for (const [k, n] of Object.entries(goods)) {
    if (!n) continue;
    const t = S.goodsTier[k] || [0, 0, 0, 0];
    let left = n;
    for (let tier = 3; tier >= 0; tier--) { const m = Math.min(t[tier], left); if (m) addItem(k, m, tier); left -= m; }
    for (let i = 0; i < left; i++) addItem(k, 1, rollSkillQuality(skillLevel('ranching')));   // waiting from before v28
    goods[k] = 0; delete S.goodsTier[k];
    got.push(counted(k, n));
    emit('gather', { skill: 'ranching', item: k, n, xp: (home === 'coop' ? 3 : 4) * n });
  }
  changed();
  return got;
}
