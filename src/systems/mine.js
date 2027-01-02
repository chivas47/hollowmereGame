// The Hollow: procedurally generated mine floors, rock breaking, ladders and lighting.
// Floors are rebuilt every visit (seeded by floor and day); only the deepest floor is saved.
import { wearing } from './gear.js';   // v398
import { G, mapNow, me } from '../core/game.js';
import { T, W, H, END } from '../core/constants.js';
import { on, emit, changed, notify, retile } from '../core/events.js';
import { addInteraction, addPrompt, addDark, addLight, addWorldUpdater } from '../core/registry.js';
import { sceneDue } from '../data/bossScenes.js';   // 319
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { ITEMS, counted } from '../data/items.js';
import { ROCKS, COAL_FROM_STONE, GEM_DROPS, MINERALS, LADDER_CHANCE } from '../data/minerals.js';
import { rng } from '../core/random.js';
import { placePlayer, useEnergy, mover, occupied } from './world.js';
import { settle } from '../core/landing.js';
import { swingAt } from './effects.js';
import { has } from './professions.js';
import { apply as applyStatus, value as statusValue } from './status/index.js';
import { luck } from './buffs.js';
import { GEODE_CHANCE, geodeFor } from '../data/guild.js';
import { CAVERN } from '../data/cavern.js';
import { RINGS } from '../data/weapons.js';
import { BUSY, MONSTERS } from '../data/monsters.js';
import { creaturesOn } from './monsters.js';
import { VENT } from '../data/forge.js';
import { tier } from '../data/upgrades.js';
import { PEAK } from '../data/nuts.js';
import { PLACEABLES } from '../data/crafting.js';
import { bandOf, CRACK, CAMPFIRE, CRYPT, ICE, MODIFIERS, modifierOf, richOre } from '../data/hollow.js';
import { SAND } from '../data/sunken.js';
import { zoneOf, specialIn } from '../data/zones.js';
import { SHAPES, freeze, distances, sealCutOff } from './hollowGen.js';
import { FLOORS } from '../data/floors.js';
import { moodOf, ringOf } from '../data/caveMood.js';
import { placeSetPieces } from './setPieces.js';   // roadmap 167
import { memoGrid } from '../core/tilekey.js';
import { ramp, SIGHT_WALLS, DEEP_DARK, BRAZIER_INNER } from '../data/lighting.js';
import { addItem } from './quality.js';
import { TILE } from '../data/tiles.js';
import { an } from '../core/format.js';
import { asFarmer, everyoneOn, besideYou } from './partner.js';

const ENTRANCE = { map: 'wilds', x: 12, y: 2, dir: 'down' };
const SPAWN = { x: 2, y: 1 };          // ladder up sits just above, at (2, 0)
const CHECKPOINT_EVERY = 5, PICK_ENERGY = 2;

// zone: 'hollow', 'cavern' (v38: the Sunken Cavern reuses the mine map), 'vent' (v39) or 'peak' (v67); eff: the Hollow-floor strength of this floor.
// 255: the band this floor is, by what it looks like: the one the Deep or the Abyss borrowed, else its own (null: none).
export const floorBand = () => MINE.borrowed || MINE.band || null;
export const MINE = { floor: 0, rocks: {}, ladder: null, zone: 'hollow', eff: 0, chests: {} };

// Mine floors are one screen (W x H) by design (v157): a floor is a single room you clear, not a place to travel.
const solidGrid = () => Array.from({ length: H }, () => Array(W).fill(TILE.caveWall));
MAPS.mine = { name: 'The Hollow', salt: 0, base: 'cave', grid: solidGrid(), objects: [], exits: {} };

// v376 (roadmap 121a): plug-in points for the floor types (systems/floors.js). layout(ctx) runs once a floor's grid is
// built, before its creatures come; wayDown(x, y) opens the way down there (by default a ladder at that tile).
const HOOKS = { layout: [], wayDown: null };
export const onLayout = (fn) => { HOOKS.layout.push(fn); };
export const onWayDown = (fn) => { HOOKS.wayDown = fn; };
export function openWay(x, y) {
  if (HOOKS.wayDown && zoneOf(MINE.zone).types) HOOKS.wayDown(x, y);   // v380: zones with floor types (data/zones.js)
  else { MAPS.mine.grid[y][x] = TILE.ladderDown; retile('mine', [[x, y]]); }   // v381: either way, the ladders' tiles are repainted
}

// v380 (roadmap 121d): every random number a floor uses comes from its own seed, by purpose, so changing one stage
// never shifts another's rolls (and every saved day keeps its floors). floor: the shape and rocks; the others each
// their own decision.
const SEEDS = { floor: [7919, 104729, 0], deep: [4243, 7121, 99], modifier: [9973, 3301, 5], rich: [131, 17, 3], layout: [313, 911, 7], ladder: [6007, 2087, 13], pieces: [5683, 1913, 17] };   // roadmap 167: pieces, the set-pieces   // v384: ladder, the rocks' chance to show it
export const floorRoll = (purpose, n, salt = 0) => { const [a, b, c] = SEEDS[purpose]; return rng(n * a + G.S.day * b + c + salt); };
// The reachable open tile nearest the middle of a floor (a ladder's place when no rock can hide it).
function middleOf(g) {
  const d = distances(g, SPAWN.x, SPAWN.y), cx = g[0].length / 2, cy = g.length / 2;
  let best = null;
  g.forEach((row, y) => row.forEach((t, x) => { if (t === TILE.caveFloor && d[y][x] > 0 && (x > 4 || y > 4) && (!best || Math.hypot(x - cx, y - cy) < best[2])) best = [x, y, Math.hypot(x - cx, y - cy)]; }));
  return best;
}

export function genFloor(n, zone = 'hollow', wanted = null) {   // v376: wanted, the floor type the ladder you took leads to
  settle(mover());   // v425: a pickaxe swing under way lands on the floor it was swung on (core/landing.js)
  const Z = zoneOf(zone), eff = Z.eff(n), R = floorRoll('floor', n, Z.salt);
  Object.assign(MINE, { tremor: null, flood: null, vents: null, gust: null, smoke: null, dark: null });   // v391: no floor's mechanics carry to the next (a top room returns early)
  MAPS.mine.sky = !!Z.sky;   // v394: an open-air zone (the Peak) is lit by the hour (render/renderer.js), its top room too
  // 1. the one-room floor every zone starts from (the bands replace it below)
  let g = solidGrid();
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) g[y][x] = R() < Z.walls ? TILE.caveWall : Z.lava && R() < Z.lava ? TILE.lava : TILE.caveFloor;
  for (let y = 1; y <= 4; y++) for (let x = 1; x <= 4; x++) g[y][x] = TILE.caveFloor;   // clear landing area
  g[0][SPAWN.x] = TILE.ladderUp;
  const door = Z.doors[n], putDoor = () => { if (door) g[door.y][door.x] = door.tile; };   // kept however the floor is built
  putDoor();
  if (Z.top && n >= Z.top.from) return (Z.top.room === 'forge' ? forgeRoom : summitRoom)(n, eff, g);
  const rockFor = (roll, ore = false) => Z.rock(roll, n, ore);
  // 2. the band: its hand-built room (a landmark, an unbeaten guardian's lair) or its shape (v366); the Deep borrows one (v373)
  const home = Z.bands ? Z.bands.of(n) : null, deep = home?.borrow ? Z.bands.deep(n, floorRoll('deep', n)) : null;   // v389: any zone's deepest band
  // the deep's own creatures (the Abyss: the whole Cavern's), not the borrowed band's
  const band = deep ? { ...deep.band, landmark: null, guardian: null, kinds: home.kinds || null } : home, shape = band && SHAPES[band.shape];
  const pocketKeys = new Set();
  let features = {};   // v386: what a shape tells its band's systems (the Buried Streets' tombs): MINE.features
  let under = {};   // v382: the ground a rock sits on, where it is not plain floor ("x,y" -> tile): sand under a Drifts rock
  MINE.cracks = {}; MINE.chests = {}; MINE.features = {};   // v380: every chest on the floor (systems/treasure.js placeChest)
  const special = band ? specialIn(zone, n, me()) : null;
  if (special) g = band[special].plan.map((row) => [...row].map((t) => (t === ICE.peg && G.S.wardrobe?.[ICE.cleats] ? ICE.pegEmpty : t)));   // v369: the cleats' peg hangs empty once they are taken
  else if (shape) {
    const made = shape(R, band, rockFor);
    g = made.grid;
    for (const p of made.pockets) for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) pocketKeys.add(`${x},${y}`);
    for (const k of made.noLadder || []) pocketKeys.add(k);   // v369: rocks on ice never hide the ladder
    under = made.under || {};
    features = made.features || {};
  } else {
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (g[y][x] !== TILE.caveFloor || (x <= 4 && y <= 4) || R() > Z.rocks) continue;
      g[y][x] = rockFor(R());
    }
  }
  if (special || shape) putDoor();   // v370: the Sunken Cavern's door, on whatever floor 80 is built as
  if (shape && door) sealCutOff(g);   // v382: nothing left sealed behind the door (the Vent's, on a Drifts floor 10)
  // 3. a rare modifier (v374): a dark floor, or a rich seam
  const mod = band && Z.modifiers ? modifierOf(n, floorRoll('modifier', n), { special, dark: !!band.dark }) : null;
  if (mod === 'rich') { const ore = richOre(n), M = floorRoll('rich', n); g.forEach((row, y) => row.forEach((t, x) => { if (ROCKS[t] && t !== ore && !pocketKeys.has(`${x},${y}`) && M() < MODIFIERS.rich.share) row[x] = ore; })); }
  // 4. rocks, cracked walls, and the rock the ladder hides under
  MINE.rocks = {};
  const keys = [], reach = distances(g, 2, 1);   // v390: a rock walled in by lava or rock can never hide the ladder
  g.forEach((row, y) => row.forEach((t, x) => {
    if (t === CRACK) MINE.cracks[`${x},${y}`] = { hp: band?.cracks?.hp || 3 };
    if (!ROCKS[t]) return;
    MINE.rocks[`${x},${y}`] = { hp: ROCKS[t].hp, ...(under[`${x},${y}`] ? { under: under[`${x},${y}`] } : {}) };   // v382: broken, it leaves its ground
    if (!pocketKeys.has(`${x},${y}`) && reach[y][x] >= 0) keys.push(`${x},${y}`);   // the ladder is never sealed in a pocket, nor walled in (found by tools/delve.mjs)
  }));
  MINE.ladder = keys.length && !special ? keys[Math.floor(R() * keys.length)] : null;   // v367: a landmark's ladder is in sight, a lair's opens when its guardian falls
  MINE.ladderable = new Set(keys); MINE.ladderRoll = floorRoll('ladder', n, Z.salt);   // v384: any of these rocks may show it (Stardew's rule: data/minerals.js LADDER_CHANCE)
  // 5. the floor's type (v376, data/floors.js): the ladder you took decides it; by the lift or the entrance, plain or busy (v259)
  const liftStop = Z.lift && n % CHECKPOINT_EVERY === 0;   // the lift's stops are never busy
  const busyRoll = Z.busy && n >= BUSY.from && !liftStop && R() < BUSY.chance;
  if (FLOORS[wanted]?.drop) wanted = null;   // v383: a shaft leads to no floor of its own
  const type = Z.types && !special ? (wanted && !(wanted === 'clear' && liftStop) ? wanted : busyRoll ? 'clear' : 'plain') : null;
  MINE.busy = type ? type === 'clear' : busyRoll;
  if (MINE.busy || (type && FLOORS[type].own)) MINE.ladder = null;   // a busy floor's ladder waits for the last creature; some types have their own way down
  else if (!MINE.ladder && !special) { const m = middleOf(g); if (m) g[m[1]][m[0]] = TILE.ladderDown; }   // no rock to hide it: a ladder in sight
  MINE.special = special; MINE.type = type; MINE.exits = []; MINE.features = features;
  // roadmap 167: the band's set-pieces on a plain or busy floor of it (never a landmark, a lair, or a floor type with pieces of its own), with
  // their own seed
  const { pieces, rocks: stoodOn } = shape && !special && band.look && (!type || type === 'plain' || type === 'clear') ? placeSetPieces(g, band.look, floorRoll('pieces', n, Z.salt), MINE.ladder) : { pieces: [], rocks: [] };
  for (const k of stoodOn) { delete MINE.rocks[k]; MINE.ladderable.delete(k); }   // rocks a piece stands on (onRocks) are gone
  // 6. light, ice and water
  MINE.dark = band?.dark && !special ? band.dark : null;   // v370: the Bone Crypts' darkness (landmarks and lairs are lit)
  MINE.tremor = band?.tremor && !special ? { ...band.tremor } : null;   // v387: the Umbrite Veins' tremors (systems/tremors.js; camps and lairs are still)
  MINE.flood = band?.flood && !special ? { ...band.flood } : null;   // v388: the Drowned Necropolis' rising water (systems/floods.js)
  MINE.vents = band?.vents && !special ? { ...band.vents } : null;   // v391: the Bellows' fire vents (systems/vents.js)
  MINE.gust = band?.gust && !special ? { ...band.gust } : null;   // v392: the Ash Slopes' gusts (systems/gusts.js)
  MINE.smoke = band?.smoke && !special ? { ...band.smoke } : null;   // v393: the Smoke Crown's smoke (systems/smoke.js)
  if (deep?.overlay === 'dark' || (mod === 'dark' && !MINE.dark)) MINE.dark = Z.bands.list.find((b) => b.dark).dark;   // v373: the Deep's overlays; v374: a dark floor
  MINE.modifier = mod;
  if (deep?.overlay === 'ice') freeze(g, R, home.freeze);
  if (deep?.overlay === 'sand') freeze(g, R, home.sandOverlay, SAND);   // v389: the Abyss' overlays: patches of sinking sand,
  if (deep?.overlay === 'tremor') MINE.tremor = { ...home.tremorOverlay };   // or tremors
  G.mineWater = special === 'landmark' ? band.landmark.water || band.water : band?.water || null;   // v368: which fish bite here (systems/fishing.js)
  // 7. the floor itself, and what comes with it
  const name = special === 'landmark' ? band.landmark.name : deep ? home.name : band?.look ? band.name : Z.name;
  Object.assign(MAPS.mine, { grid: g, name: `${name}, floor ${n}`, theme: band?.look || Z.theme, pieces });
  const newBand = home && MINE.band !== home.id;
  Object.assign(MINE, { floor: n, zone, eff, band: home?.id || null, borrowed: deep ? deep.band.id : null, overlay: deep?.overlay || null });
  Z.deepest(me(), n);
  for (const fn of HOOKS.layout) fn({ g, n, zone, type, special, roll: floorRoll('layout', n) });   // v376: the floor type's pieces, and its ladders' marks
  emit('world:changed', 'mine');
  emit('mine:floor', { floor: n, rng: R, zone, eff, busy: MINE.busy, special, guardian: special === 'guardian' ? band.guardian : null, type, kinds: band?.kinds || null });   // v382: kinds, the band's creatures
  if (MINE.busy) notify('A busy floor! The ladder shows once every creature here is down.');
  if (mod) notify(MODIFIERS[mod].note);   // v374
  if (newBand && home.arrive && special !== 'guardian') notify(home.arrive);   // v366: entering a band says what is different here
  if (deep) notify(`Like ${deep.band.name.replace(/^The /, 'the ')}${deep.overlay ? `, ${home.overlayNote[deep.overlay]}` : ''}.`);   // v373: what this Deep floor borrows (v389: its overlay's words from the band)
  if (special && !(special === 'guardian' && sceneDue(me(), band.guardian.kind))) notify(band[special].arrive);   // v367: a landmark or a lair says so; 319: a guardian's scene does it instead, the first time
}

// v367 (roadmap 120b): a guardian falls: the ladder down opens where its lair's plan says, and the first time its
// hoard is yours. From then on its floor is a plain floor of the band.
on('monster:slain', ({ kind, map }) => {
  if (map !== 'mine' || MINE.special !== 'guardian') return;
  const Z = zoneOf(MINE.zone), band = Z.bands.of(MINE.floor), gd = band.guardian;   // v386: any zone's guardian (data/zones.js record)
  if (!gd || kind !== gd.kind) return;
  const H0 = Z.record(me()), first = !H0.beaten.includes(band.id);
  if (first) H0.beaten.push(band.id);
  MINE.special = null;
  openWay(gd.ladder.x, gd.ladder.y);   // v376
  if (first) {
    const got = Object.entries(gd.hoard).map(([k, n]) => {
      if (PLACEABLES[k]) G.S.kit[k] = (G.S.kit[k] || 0) + n; else addItem(k, n);
      return counted(k, n, true);
    });
    notify(`${MONSTERS[kind].name} falls! ${gd.hoardLine || 'In its lair'}: ${got.join(', ')}. A ladder leads down.`);   // v380: each guardian's own line
  } else notify(`${MONSTERS[kind].name} falls again. A ladder leads down.`);
  emit('mine:ladder', { floor: MINE.floor, zone: MINE.zone });
  emit('hollow:guardian', { band: band.id, first });
  changed();
});

addPrompt(USE.fixture, ({ tile, mapId }) => (mapId === 'mine' && tile === CAMPFIRE.tile ? 'Rest by the fire' : null));   // v367
// v367: the campfire at a band's camp: health back to full once a day, for half an hour. v383: each zone keeps its own
// day (data/zones.js camp), and a camp gives back its landmark's heal of your health (the Cavern's: half).
export function restAtFire() {
  const S = me(), Z = zoneOf(MINE.zone), log = Z.record(S), heal = Z.bands.of(MINE.floor).landmark?.heal ?? 1;
  if (log.rested === S.day) { notify('The fire has burned low. It will be built up again tomorrow.'); return false; }
  if (S.hp >= S.maxHp) { notify('You warm your hands at the fire. You feel fine already.'); return false; }
  S.hp = Math.min(S.maxHp, S.hp + Math.round(S.maxHp * heal)); log.rested = S.day; S.time += CAMPFIRE.minutes;
  notify(heal >= 1 ? 'You rest by the miners\' fire for half an hour. Your wounds stop aching.' : 'You rest by the fire for half an hour. The worst of the aching eases.');
  changed();
  return true;
}

// v259 (85h): the last creature on a busy floor is down: a ladder opens on open floor near the middle.
on('mine:cleared', () => {
  if (!occupied('mine') || !MINE.busy) return;
  MINE.busy = false;
  const g = MAPS.mine.grid, open = [];
  const gw = g[0].length, gh = g.length;   // v366: the floor's own size
  for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) if (g[y][x] === TILE.caveFloor && (x > 4 || y > 4)) open.push([x, y]);
  if (!open.length) return;
  const [x, y] = open.sort((a, b) => Math.hypot(a[0] - gw / 2, a[1] - gh / 2) - Math.hypot(b[0] - gw / 2, b[1] - gh / 2))[0];
  openWay(x, y);   // v376: the marked ladders (systems/floors.js)
  tellBelow('Every creature is down. A ladder opens up!');
  emit('mine:ladder', { floor: MINE.floor, zone: MINE.zone });
  changed();
});

// v39: the vent's top floor: a quiet room with the forge, no rocks and no monsters.
function forgeRoom(n, eff, g) {
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) g[y][x] = TILE.caveFloor;
  g[0][SPAWN.x] = TILE.ladderUp;
  g[VENT.forge.y][VENT.forge.x] = TILE.forge;
  MINE.rocks = {}; MINE.ladder = null; MINE.chests = {};
  Object.assign(MAPS.mine, { grid: g, name: `${VENT.name}: the forge`, theme: 'ember' });
  Object.assign(MINE, { floor: n, zone: 'vent', eff });
  G.S.ventDeepest = Math.max(G.S.ventDeepest || 0, n);
  emit('world:changed', 'mine');
  emit('mine:floor', { floor: n, rng: () => 1, zone: 'vent', eff });
}

// v67: the peak's summit: a quiet room with the nut cache (systems/nuts.js), no rocks and no monsters.
function summitRoom(n, eff, g) {
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) g[y][x] = TILE.caveFloor;
  g[0][SPAWN.x] = TILE.ladderUp;
  if (!G.S.nuts.summit) g[6][12] = TILE.altar;
  MINE.rocks = {}; MINE.ladder = null; MINE.chests = {};
  Object.assign(MAPS.mine, { grid: g, name: `${PEAK.name}: the summit`, theme: 'peak' });
  Object.assign(MINE, { floor: n, zone: 'peak', eff });
  G.S.nuts.peakDeepest = Math.max(G.S.nuts.peakDeepest, n);
  emit('world:changed', 'mine');
  emit('mine:floor', { floor: n, rng: () => 1, zone: 'peak', eff });
}

// ---- 449: two farmers, one floor ----
// The mine holds one floor. Whoever comes in joins the floor the other is on (enterMine); whoever changes floor down
// there brings the other along (systems/partner.js). What a floor does by itself (its hazards, its type's clock) runs
// while either is there: addFloorClock. In it, everyoneOn('mine', fn) reaches each of them as themselves.
const otherFarmer = () => (mover() === 'p2' ? G.S : G.P2);
// fn as a farmer who is down there: whoever is acting, if they are, else the other; not at all with nobody there.
export const asOneBelow = (fn) => (me()?.map === 'mine' ? fn() : mover() === 'you' && G.P2?.map === 'mine' ? asFarmer('p2', fn) : undefined);
export const addFloorClock = (fn) => addWorldUpdater((dt) => { if (!G.paused) asOneBelow(() => fn(dt)); });
// Says something to everyone down there, each in their own half.
export const tellBelow = (msg) => everyoneOn('mine', () => notify(msg));
// fn when the floor is gone: a new one is laid, a game is loaded, or the last farmer leaves. Not when one of two does.
export function onFloorGone(fn) {
  for (const ev of ['mine:floor', 'game:loaded']) on(ev, fn);
  on('map:changed', () => { if (!occupied('mine')) fn(); });
}
// Down to the floor the other farmer is on: at its landing, or beside them if they stand on it or it is gone (fallen in, aflame).
function joinFloor() {
  const g = MAPS.mine.grid, other = otherFarmer(), who = mover() === 'p2' ? G.S.profile?.name : G.S.partner.name;
  placePlayer('mine', SPAWN.x, SPAWN.y, 'down');
  if (g[SPAWN.y][SPAWN.x] !== TILE.caveFloor || Math.hypot(other.x - me().x, other.y - me().y) < T) Object.assign(me(), besideYou(other));
  G.swing = null;
  emit('map:changed', 'mine');
  notify(`${MAPS.mine.name}, with ${who || 'the other farmer'}.`);
  changed();
}
const joins = () => me().map !== 'mine' && otherFarmer()?.map === 'mine';

export function enterMine(n, zone = 'hollow', type = null) {
  if (joins()) { joinFloor(); return; }
  genFloor(n, zone, type);
  placePlayer('mine', SPAWN.x, SPAWN.y, 'down');
  G.swing = null;
  emit('map:changed', 'mine');
  if (MINE.special !== 'guardian') notify(MAPS.mine.name);   // 324: a guardian's own line is the only one as you arrive
  changed();
}

export function leaveMine() {
  const out = MINE.zone === 'peak' ? { map: 'island', x: PEAK.entrance.x, y: PEAK.entrance.y + 1, dir: 'down' } : ENTRANCE;   // v67
  placePlayer(out.map, out.x, out.y, out.dir);
  if (!occupied('mine')) MINE.band = null;   // 449: still the other farmer's
  emit('map:changed', out.map);
  changed();
}

// Floors you can start on: 1 and every fifth floor reached, or every floor reached with the mine lift.
export function checkpoints() {
  if (G.S.projects?.lift) return Array.from({ length: Math.max(1, G.S.mineDeepest) }, (_, i) => i + 1);
  const out = [1];
  for (let f = CHECKPOINT_EVERY; f <= G.S.mineDeepest; f += CHECKPOINT_EVERY) out.push(f);
  return out;
}

// A save made underground reloads at the entrance, since floors are not saved.
on('game:loaded', () => { if (mapNow() === 'mine') placePlayer(ENTRANCE.map, ENTRANCE.x, ENTRANCE.y, ENTRANCE.dir); });
on('mine:faint', leaveMine);

// v38: a shaft in the cavern drops you several floors and costs some health. v382: drop, [fewest, most] floors, and
// hurt, the share of your health it costs, for any hole (a Drifts sinkhole: data/sunken.js SINK).
export function fallDown(drop = CAVERN.shaftDrop, hurt = CAVERN.shaftHurt) {
  const S = me(), [a, b] = drop, n = a + Math.floor(Math.random() * (b - a + 1));
  S.hp = Math.max(1, S.hp - Math.round(S.maxHp * hurt));
  enterMine(MINE.floor + n, MINE.zone);
  notify(`You drop ${n} floors, to ${MAPS.mine.name}.`);
}

addInteraction(USE.fixture, ({ tx, ty, tile, mapId }) => {
  if (tile === TILE.mineEntrance) { if (joins()) joinFloor(); else emit('ui:mineEntrance'); return true; }   // 449: no floor to choose while the other is on one
  if (mapId !== 'mine') return false;
  if (tile === CAMPFIRE.tile) { restAtFire(); return true; }   // v367
  if (tile === TILE.ladderUp) { leaveMine(); return true; }
  if (tile === TILE.ladderDown) {   // v376: the floor type that ladder leads to; v383: a shaft's ladder drops you (data/floors.js drop)
    const type = MINE.exits?.find((e) => e.x === tx && e.y === ty)?.type || null, drop = type && FLOORS[type]?.drop;
    if (drop) fallDown(drop.floors, drop.hurt); else enterMine(MINE.floor + 1, MINE.zone, type);
    return true;
  }
  if (tile === TILE.cavernDoor) { G.S.cavernOpen = true; enterMine(1, 'cavern'); return true; }   // v38
  if (tile === TILE.ventDoor) { G.S.ventOpen = true; enterMine(1, 'vent'); return true; }       // v39
  if (tile === TILE.forge) { emit('ui:forge'); return true; }
  if (tile === TILE.shaft) { fallDown(); return true; }
  return false;
});

// Breaks the rock at a tile: its stone or ore, a chance of coal, a gem or a geode, the ladder if it hid there.
// Used by the pickaxe and by bombs (systems/treasure.js). quiet: no notice for plain stone (bombs break many at once).
export function breakRock(tx, ty, quiet = false) {
  const key = `${tx},${ty}`, rock = ROCKS[MAPS.mine.grid[ty]?.[tx]];
  if (!rock || !MINE.rocks[key]) return false;
  const n = rock.amount[0] + Math.floor(Math.random() * (rock.amount[1] - rock.amount[0] + 1)) + (rock.item !== 'stone' && has('miner') ? 1 : 0) + (rock.item !== 'stone' && G.S.mastery.claimed.includes('mining') ? 1 : 0);   // v34: miner; v40: mining mastery
  addItem(rock.item, n);
  const lucky = 1 + 2 * luck();   // v35: the day's luck shifts coal and gem chances by up to a fifth
  const coal = rock.item === 'stone' && Math.random() < COAL_FROM_STONE * (has('prospector') ? 2 : 1) * lucky;   // v34: prospector
  if (coal) addItem('coal');
  // v34: the excavator doubles the chance of a gem or egg; the geologist finds gems in pairs half the time.
  const gr = Math.random() / (has('excavator') ? 2 : 1) / lucky, gem = GEM_DROPS.find(([, c], i) => gr < GEM_DROPS.slice(0, i + 1).reduce((a, [, x]) => a + x, 0))?.[0];
  if (gem) { addItem(gem, has('geologist') && MINERALS[gem]?.gem && Math.random() < 0.5 ? 2 : 1); notify(`You found ${ITEMS[gem].name.toLowerCase()}!`); }
  // v37: geodes, twice as often for the excavator (Stardew's excavator doubles geode finds).
  if (Math.random() < GEODE_CHANCE * (has('excavator') ? 2 : 1) * lucky) { const k = geodeFor(MINE.eff); addItem(k); notify(`You found ${an(ITEMS[k].name.toLowerCase())}!`); }
  const ground = MINE.rocks[key].under || TILE.caveFloor;   // v382: what the rock sat on (sand in the Drifts)
  delete MINE.rocks[key];
  emit('gather', { skill: 'mining', item: rock.item, xp: rock.xp });
  // v384: the ladder shows under the rock it hides beneath, or by Stardew's chance under any rock it could hide under
  const L = LADDER_CHANCE, found = key === MINE.ladder || (!!MINE.ladder && MINE.ladderable?.has(key)
    && MINE.ladderRoll() < L.base + L.luck * luck() + (creaturesOn('mine').length ? 0 : L.cleared));
  if (found) {
    MINE.ladder = null;   // one way down a floor
    const shaft = MINE.zone === 'cavern' && Math.random() < CAVERN.shaft;   // v38
    if (shaft) MAPS.mine.grid[ty][tx] = TILE.shaft; else openWay(tx, ty);   // v376: in the Hollow, the marked ladders
    notify(shaft ? 'You found a shaft! It drops several floors.' : 'You found a ladder down!');
    emit('mine:ladder', { floor: MINE.floor, zone: MINE.zone });   // v67: the peak's nut floors
  }
  else { MAPS.mine.grid[ty][tx] = ground; if (!quiet && (rock.item !== 'stone' || coal)) notify(`+${counted(rock.item, n)}${coal ? ', +1 Coal' : ''}`); }
  retile('mine', [[tx, ty]]);
  changed();
  return true;
}

addInteraction(USE.mineRock, ({ tx, ty, tile, item, mapId }) => {
  if (mapId !== 'mine' || item !== 'pick') return false;
  if (tile === CRACK) return hitCrack(tx, ty);   // v366: the Rootways' cracked walls
  if (!ROCKS[tile]) { notify('Nothing to break there.'); return true; }
  if (!useEnergy(PICK_ENERGY)) return true;
  const rocks = MINE.rocks, st = rocks[`${tx},${ty}`];
  swingAt(tx, ty, 'pick', () => {   // v425: the blow counts as the pick lands, on the floor it was swung on
    if (MINE.rocks !== rocks || rocks[`${tx},${ty}`] !== st) return;
    st.hp -= tier(me(), 'pick').power + (G.S.toolEnch.pick === 'powerful' ? 1 : 0);   // v39: pickaxe tiers, powerful
    if (st.hp > 0) changed(); else breakRock(tx, ty);
  });
  return true;
});

// v366 (roadmap 120a): a cracked wall takes a few pickaxe hits (energy as a rock), then opens: a shortcut between two
// tunnels or the way into a sealed pocket of ore. Bombs break it at once (systems/treasure.js).
export function breakCrack(tx, ty) {
  const key = `${tx},${ty}`;
  if (MAPS.mine.grid[ty]?.[tx] !== CRACK) return false;
  delete MINE.cracks[key];
  MAPS.mine.grid[ty][tx] = TILE.caveFloor;
  emit('gather', { skill: 'mining', item: 'stone', xp: 3 });
  retile('mine', [[tx, ty]]);
  changed();
  return true;
}
function hitCrack(tx, ty) {
  if (!useEnergy(PICK_ENERGY)) return true;
  const cracks = MINE.cracks, st = cracks[`${tx},${ty}`] || (cracks[`${tx},${ty}`] = { hp: 3 });
  swingAt(tx, ty, 'pick', () => {   // v425: as the pick lands, if the wall is still there
    if (MINE.cracks !== cracks || cracks[`${tx},${ty}`] !== st) return;
    st.hp -= tier(me(), 'pick').power + (G.S.toolEnch.pick === 'powerful' ? 1 : 0);
    if (st.hp > 0) { changed(); return; }
    if (breakCrack(tx, ty)) notify('The cracked wall gives way.');
  });
  return true;
}

// v370 (roadmap 120e): a cold brazier in the Bone Crypts takes a piece of coal and lights its chamber for the visit;
// the Ossuary Chapel's altar gives the dead's ward (+3 defense until the day ends), once a day.
export function lightBrazier(tx, ty) {
  const S = me();
  if ((S.bag.coal || 0) < CRYPT.coal) { notify('The brazier is cold. A piece of coal would light it.'); return false; }
  S.bag.coal -= CRYPT.coal;
  MAPS.mine.grid[ty][tx] = CRYPT.lit;
  emit('sfx', 'chime'); retile('mine', [[tx, ty]]);
  notify('The coal catches. Light spills across the chamber.');
  changed();
  return true;
}
export function prayAtAltar() {
  const H0 = G.S.hollow;
  if (H0.prayed === G.S.day) { notify('The bones are quiet. Come back tomorrow.'); return false; }
  H0.prayed = G.S.day; applyStatus('player', 'ward', { until: END, params: { levels: CRYPT.ward }, source: 'altar' });   // v396: a status, until the day ends
  emit('sfx', 'chime');
  notify(`You kneel at the bone altar. A cold calm settles over you: defense +${CRYPT.ward.defense} until the day ends.`);
  changed();
  return true;
}
addInteraction(USE.ownUse, ({ tx, ty, tile, mapId }) => {
  if (mapId !== 'mine') return false;
  if (tile === CRYPT.brazier) { lightBrazier(tx, ty); return true; }
  if (tile === CRYPT.lit) { notify('The brazier burns steadily.'); return true; }
  if (tile === CRYPT.altar && MINE.special === 'landmark') { prayAtAltar(); return true; }
  return false;
});
addPrompt(USE.ownUse, ({ tile, mapId }) => (mapId !== 'mine' ? null : tile === CRYPT.brazier ? 'Light the brazier (1 coal)' : tile === CRYPT.altar && MINE.special === 'landmark' ? 'Pray at the altar' : null));

// The mine's dark, through the lighting engine (systems/lighting.js). Roadmap 163: the ring of dark round you, its
// reach and colour by band (data/caveMood.js RING, dark), lifted round what glows (systems/caveLight.js). v370: a dark
// floor (the Bone Crypts, a dark modifier) is nearly black, lifted only by you and its lit braziers. v394: a floor
// under the sky has no cave dark (the hour's light instead: systems/skylight.js). Walls hold your light back
// (data/lighting.js SIGHT_WALLS).
const darkHere = (mapId) => mapId === 'mine' && (MINE.dark || !MAPS.mine.sky);
addDark(({ mapId }) => {
  if (!darkHere(mapId)) return null;
  if (MINE.dark) return [{ ...DEEP_DARK, deep: true }];
  return [{ rgb: moodOf(MAPS.mine.theme)?.dark || '6,5,10', alpha: ringOf(MAPS.mine.theme).alpha }];
});
// How far you see: the glow ring (v36; v251 or the umbrite band), sandblind (v397); in the ring, a camp lit by its
// fire and a lair lit so you can see what you fight (v367).
function sight(ring) {
  const glow = wearing('glowring') ? 1.4 : 1, see = glow * Math.max(0.3, statusValue('vision'));
  return ring ? see * (MINE.special === 'landmark' ? 2.6 : MINE.special === 'guardian' ? 2 : 1) : see;
}
const litBraziers = () => memoGrid('mine', 'braziers', (g) => {
  const out = [];
  g?.forEach((row, ty) => { for (let tx = 0; tx < row.length; tx++) if (row[tx] === CRYPT.lit) out.push([tx * T + 8, ty * T + 8]); });
  return out;
});
addLight(({ mapId, viewer }) => {
  if (!darkHere(mapId)) return null;
  const x = viewer.x, y = viewer.y - 6;   // v139: round the farmer this view follows
  if (!MINE.dark) {
    const ring = ringOf(MAPS.mine.theme), k = sight(true);
    return [{ x, y, r: ring.outer * k, cut: 1, shape: ramp(ring.inner / ring.outer), walls: SIGHT_WALLS }];
  }
  const D = MINE.dark, k = sight(false);
  const out = [{ x, y, r: D.outer * k, cut: 1, shape: ramp(D.inner / D.outer), pierce: true, walls: SIGHT_WALLS }];
  for (const [bx, by] of litBraziers()) out.push({ x: bx, y: by, r: D.brazier, cut: 1, shape: ramp(BRAZIER_INNER / D.brazier), pierce: true, walls: true, fixed: true });
  return out;
});
