#!/usr/bin/env node
// Roadmap 122c: the delve simulator. How hard is a mine, band by band? tools/balance.mjs is the economy bot (it farms a
// year and mines only for the ore it needs, never hurt); this tool plays one-day descents instead, to tune difficulty:
// how deep a run gets before the day, health or energy runs out, how long a floor takes, what it costs in health and
// what it earns in ore.
//
// The floors are the game's own: every floor is built by systems/mine.js, its creatures by systems/monsters.js with
// their real health and damage, its ladders, shafts, floor types, sinkholes and camps by the game's systems, and the
// way down opens by the game's own rules (breaking the ladder rock, the keeper or the key bearer falling, using a
// hatch, finding the miner, a guardian's fall). What is modelled is the player: how long each action takes and how
// often a creature lands a hit. Those assumptions are MODEL and GEAR below, in game time, and every report prints them.
//
//   node tools/delve.mjs                         the Sunken Cavern from floor 1: 40 runs each of the fast and the greedy player
//   node tools/delve.mjs --zone hollow --from 41 --runs 20 --policy greedy --gear late
//   node tools/delve.mjs --out delve.md --json delve.json
import { writeFileSync } from 'node:fs';
import { G } from '../src/core/game.js';
import { newState } from '../src/core/state.js';
import { END } from '../src/core/constants.js';
import { runInteractions } from '../src/core/registry.js';
import { emit, on } from '../src/core/events.js';
import { apply as applyStatus, tick as statusTick, value as statusValue, resolveHit } from '../src/systems/status/index.js';
import { AFFLICTIONS } from '../src/data/debuffs.js';
import { blowType, hpCap } from '../src/systems/afflictions.js';
import { speedMult } from '../src/systems/buffs.js';
import { MAPS } from '../src/data/maps.js';
import { ITEMS } from '../src/data/items.js';
import { ROCKS } from '../src/data/minerals.js';
import { WEAPONS } from '../src/data/weapons.js';
import { FLOORS, KEY, MINER } from '../src/data/floors.js';
import { CAMPFIRE, WATER } from '../src/data/hollow.js';
import { SAND, SINKHOLE, SINK, TOMB, FLOOD } from '../src/data/sunken.js';
import { surfaceOf } from '../src/data/surfaces.js';
import { floodTurn } from '../src/systems/floods.js';
import { lines as ventLines } from '../src/systems/vents.js';
import { zoneOf } from '../src/data/zones.js';
import { MINE, enterMine, breakRock, fallDown } from '../src/systems/mine.js';
import { slimes } from '../src/systems/monsters.js';
import { tileKind } from '../src/data/mineTiles.js';
import { here, walkable, along, openExits } from '../src/systems/floorKit.js';
import '../src/systems/floors.js';
import { openChest } from '../src/systems/treasure.js';
import '../src/systems/sinkholes.js';
import '../src/systems/tombs.js';

// ---- What is assumed about the player (game seconds; the clock runs 10 minutes a 5 real seconds: core/constants TICK) ----
export const MODEL = {
  walk: 0.36,          // s a tile: 62 px a second (systems/player.js), times 1.4 for the turns a real route takes
  sandSlow: 1 / 0.6,   // sinking sand's pace (data/surfaces.js sand)
  hit: 0.45,           // s a pick swing and the step between (data/animation.js pick: 0.34 s)
  swingDps: 3.33,      // sword damage a second per point of weapon damage, combos included (data/animation.js COMBO)
  aim: 0.75,           // share of swings that land
  exposure: 0.35,      // hits a creature lands per second of fighting it (at most 1: systems/health.js INVULNERABLE)
  passBy: 0.25,        // chance a creature you do not fight lands one hit as you pass it
  eatBelow: 0.35,      // eats when health or energy falls below this share
  foodEnergy: 1 / 0.45, // energy a dish gives per point of health (Stardew: health is 0.45 of a dish's energy)
  restBelow: 0.6,      // rests at a camp's fire below this share
  climb: 2,            // s to take a ladder
  stepOff: 0.6,        // chance a player sees the sand give (SINK.warn to react) and steps off before it opens
  smokeSlow: 1.25,     // v393: how much longer a way takes through the Smoke Crown's smoke (you see little, and feel your way)
  nearEdge: 0.3,       // v392: share of the Ash Slopes' standing time spent near enough a ledge for a gust to push you over
  ventWait: 1.2,       // v391: seconds a player waits at a line of vents for the gap between blasts (it crosses about half the floor's lines)
  dodge: 0.75,         // v387: chance a player busy mining or fighting sees a tremor's shadow (its warn) and steps out from under it
  puzzle: 90,          // s a floor type it does not play takes to solve (the Hollow's runes, races, songs, seams): then its way opens
};
// What each player carries (Stardew's gear by role at that point of the game).
export const GEAR = {
  start: { weapon: 'oldblade', pick: 1, def: 0, combat: 0, food: 2, foodHeal: 20, energy: 270 },     // the first days in the Hollow: the starting pickaxe and blade
  early: { weapon: 'cutlass', pick: 3, def: 2, combat: 6, food: 4, foodHeal: 60, energy: 270 },      // just through the Cavern's door
  mid:   { weapon: 'greatsword', pick: 4, def: 4, combat: 8, food: 6, foodHeal: 80, energy: 270 },
  late:  { weapon: 'duneblade', pick: 6, def: 5, combat: 10, food: 8, foodHeal: 100, energy: 270 },
};
// How each player plays: which ladder it takes, first choice first (types not listed: last); the share of a floor's
// creatures it ends up fighting; and how many ore rocks in reach it takes on a floor once the way down shows, the most
// valuable first (ore: 0, it leaves at once), only those whose ore sells for at least `worth`.
export const POLICIES = {
  fast: { prefer: ['shaft', 'sinkhole', 'quake', 'flood', 'bellows', 'gale', 'smoke', 'plain', 'quench', 'ambush', 'clear', 'miner', 'key', 'hoard'], fight: 0.35, ore: 0 },
  // v385: greed is ore and rich floors (a hoard first, then floors with loot or a chest), not fighting every creature for
  // one chest: a busy floor is a fighter's choice
  greedy: { prefer: ['hoard', 'tomb', 'plain', 'ambush', 'miner', 'key', 'clear', 'quake', 'flood', 'bellows', 'gale', 'smoke', 'quench', 'sinkhole', 'shaft'], fight: 0.5, ore: 10, worth: 25 },   // v385: ten rocks a floor (more cost more time than they are worth: tools/delve.mjs)
};
const PLAYED = new Set(['plain', 'clear', 'hoard', 'key', 'ambush', 'miner', 'sinkhole', 'shaft', 'tomb', 'quake', 'flood', 'quench', 'bellows', 'gale', 'smoke']);
// v385: what a run carries out, at sell prices: ore, gems, coal, and what chests give (bars, geodes)
const ORE_VALUE = (bag) => Object.entries(bag).reduce((s, [k, n]) => s + (ITEMS[k]?.sell || 0) * (n || 0), 0);
const ROCKS_ITEMS = new Set(Object.values(ROCKS).map((r) => r.item));
const DIRS = [[0, 1], [0, -1], [1, 0], [-1, 0]];
// Steps on foot from (sx, sy) over ground you can walk on (rocks, objects and walls stop you; you reach a rock by
// standing beside it): -1 where you cannot walk.
function steps(g, sx, sy) {
  const d = g.map((row) => row.map(() => -1)), q = [[sx, sy]];
  d[sy][sx] = 0;
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [a, b] of DIRS) { const nx = x + a, ny = y + b; if (d[ny]?.[nx] === -1 && tileKind(g[ny][nx]) === 'floor') { d[ny][nx] = d[y][x] + 1; q.push([nx, ny]); } }
  }
  return d;
}

// ---- One descent ----
// v397: the run being played, for the faint a debuff can cause (health.js emits player:fainted).
let current = null;
on('player:fainted', () => { if (current) current.fainted = true; });
export function delve({ zone = 'cavern', from = 1, policy = 'fast', gear = 'mid', day = 3, start = 9 * 60, cap = 150 } = {}) {
  const P = GEAR[gear], POL = POLICIES[policy], S = (G.S = newState());
  Object.assign(S, { day, time: start, energy: P.energy, cavernOpen: true });
  S.cutscenes.hollow = S.cutscenes.cavern = 1;
  S.maxHp = S.hp = 100 + 5 * P.combat;
  G.paused = false; G.cut = null; G.dialog = { you: false, p2: false };
  const run = { falls: 0, stones: 0, rocksHere: 0, zone, policy, gear, from, deepest: from, end: null, food: P.food, bands: {}, unplayed: 0, caught: 0, shafts: 0, afflicted: 0, fainted: false };
  current = run;
  const bag0 = { ...S.bag };
  let pos = [2, 1], floorStart, fell = false, stood = 0, busy = 0;   // busy: seconds this floor spent mining or fighting (standing still)   // stood: seconds on this tile so far (the game's sand counts them across rocks)   // fell: the sand took you mid-floor
  const clock = (secs) => { S.time += (secs / 5) * 10; floodTurn(secs, { chill: false }); statusTick(secs); if (S.hp < S.maxHp * MODEL.eatBelow) eat(); };   // v397: debuffs run with the clock (bleeding, burns, drains)   // secs of play: the clock's 10 minutes every 5 seconds; v388: the water rises meanwhile (the game's own flood)
  const ended = () => {
    if (S.hp <= 0 || run.fainted) run.end = 'health';   // v397: a debuff's damage over time can make you faint (the game's own faint)
    else if (S.time >= END) run.end = 'day';
    else if (MINE.floor - from >= cap) run.end = 'cap';
    else if (zoneOf(zone).top && MINE.floor >= zoneOf(zone).top.from) run.end = 'top';   // v390: a climb's top room (the forge, the summit): the climb is done
    return !!run.end;
  };
  const eat = () => {   // a dish gives health and energy (Stardew's food by role)
    while ((S.hp < S.maxHp * MODEL.eatBelow || S.energy < P.energy * MODEL.eatBelow) && run.food > 0) {
      S.hp = Math.min(hpCap(), S.hp + Math.round(P.foodHeal * statusValue('healReceived')));   // v397: haunted, rot, curses
      S.energy = Math.min(P.energy, S.energy + Math.round(P.foodHeal * MODEL.foodEnergy)); run.food--;
    }
  };
  const hurt = (n) => { S.hp -= n; eat(); };
  const dps0 = WEAPONS[P.weapon].damage * MODEL.swingDps * MODEL.aim;
  // v397 (roadmap 127): slower hands, misses and fright cut damage a second; a landed blow goes through the damage
  // pipeline (defense down, death mark) and may give the creature's debuff, as systems/afflictions.js does.
  const dpsNow = () => dps0 * statusValue('attackSpeed') * (1 - Math.min(0.95, statusValue('missChance'))) * statusValue('attackMult');
  const blow = (m) => {
    const raw = Math.max(1, Math.round(m.dmg) - P.def - (statusValue('defense', 'player', 0)));
    hurt(Math.max(1, Math.round(resolveHit({ amount: raw, type: blowType(m.kind || 'slime'), target: 'player' }).amount)));
    const a = AFFLICTIONS[m.kind || 'slime'];
    if (a && !a.charge && Math.random() < a.chance) { applyStatus('player', a.status, { source: m.kind }); run.afflicted++; }
  };
  // A fight where it stands: on sinking sand as often as the floor is sand; a fight that holds you there past the sand's
  // warning (SINK.still and SINK.warn) drops you through, as the game's sand would (systems/sinkholes.js).
  function fight(m) {
    const secs = m.hp / dpsNow(), hits = Math.floor(secs * MODEL.exposure + Math.random());
    clock(secs); busy += secs;
    for (let i = 0; i < hits && S.hp > 0; i++) blow(m);
    const i = slimes.indexOf(m); if (i >= 0) slimes.splice(i, 1);
    if (S.hp > 0 && secs >= SINK.still + SINK.warn && Math.random() < sandShare()) { run.caught++; fell = true; fallDown(SINK.drop, SINK.hurt); eat(); }
    return m;
  }
  const sandShare = () => { const g = MAPS.mine.grid, all = g.flat(); return all.filter((t) => t === SAND).length / Math.max(1, all.filter((t) => t !== 'X').length); };
  // v388: slow ground by its own pace (data/surfaces.js: sand, floodwater), as a share of the floor; cold floodwater
  // (a flooding floor's chill) costs health for the share of the way that is wading
  const slow = () => { const g = MAPS.mine.grid, open = g.flat().filter((t) => t !== 'X' && t !== WATER); let k = 0, wet = 0; for (const t of open) { const sf = surfaceOf(t); if (sf && sf.max < 1) k += 1 / sf.max - 1; if (t === FLOOD) wet++; } return { k: k / Math.max(1, open.length), wet: wet / Math.max(1, open.length) }; };
  const walk = (steps) => {
    const { k, wet } = slow(), secs = Math.max(0, steps) * MODEL.walk * (1 + k) * (MINE.smoke ? MODEL.smokeSlow : 1) / Math.max(0.2, speedMult());   // v397: slowed by debuffs
    clock(secs);
    if (MINE.flood?.chill && wet) hurt(Math.round(secs * wet * MINE.flood.chill * S.maxHp));
  };
  // the nearest tile to stand on beside (x, y), from where you are: [x, y, steps]; firm ground before sand
  function standBy(x, y) {
    const g = MAPS.mine.grid, d = steps(g, pos[0], pos[1]);
    const spots = DIRS.map(([a, b]) => [x + a, y + b]).filter(([a, b]) => d[b]?.[a] >= 0);
    spots.sort((A, B) => (g[A[1]][A[0]] === SAND) - (g[B[1]][B[0]] === SAND) || d[A[1]][A[0]] - d[B[1]][B[0]]);
    return spots[0] ? [...spots[0], d[spots[0][1]][spots[0][0]]] : null;
  }
  function use(x, y) { stood = 0; const s = standBy(x, y) || [x, y, steps(MAPS.mine.grid, pos[0], pos[1])[y]?.[x] ?? 0]; walk(s[2]); pos = [s[0], s[1]]; return runInteractions({ tx: x, ty: y, tile: MAPS.mine.grid[y][x], mapId: 'mine', item: 'hoe' }); }
  // breaks the rock at (x, y) as the game does; standing on sinking sand long enough, the sand takes you
  function mineRock(x, y) {
    const t = MAPS.mine.grid[y][x], s = standBy(x, y);
    if (!s || !ROCKS[t]) return false;
    if (s[0] !== pos[0] || s[1] !== pos[1]) stood = 0;
    walk(s[2]); pos = [s[0], s[1]];
    const hits = Math.ceil(ROCKS[t].hp / P.pick), secs = hits * MODEL.hit;
    eat();
    if (S.energy < 2 * hits) { run.end = 'energy'; return false; }
    S.energy -= 2 * hits; clock(secs); stood += secs; busy += secs;
    if (MAPS.mine.grid[s[1]][s[0]] === SAND && stood >= SINK.still) {   // the sand gives, and you are still on it
      stood = 0;
      if (Math.random() < MODEL.stepOff) { MAPS.mine.grid[s[1]][s[0]] = SINKHOLE; pos = standBy(x, y)?.slice(0, 2) || pos; for (let i = 0; i < 20 && MINE.rocks[`${x},${y}`]; i++) breakRock(x, y, true); return true; }   // saw it give and stepped off
      MAPS.mine.grid[s[1]][s[0]] = SINKHOLE; run.caught++;
      runInteractions({ tx: s[0], ty: s[1], tile: SINKHOLE, mapId: 'mine', item: 'hoe' });
      return 'fell';
    }
    for (let i = 0; i < 20 && MINE.rocks[`${x},${y}`]; i++) breakRock(x, y, true);
    run.rocksHere++;
    return true;
  }
  const reachableRocks = () => {
    const d = steps(MAPS.mine.grid, pos[0], pos[1]);
    return Object.keys(MINE.rocks).map((k) => k.split(',').map(Number)).filter(([x, y]) => DIRS.some(([a, b]) => d[y + b]?.[x + a] >= 0)).sort((A, B) => Math.hypot(A[0] - pos[0], A[1] - pos[1]) - Math.hypot(B[0] - pos[0], B[1] - pos[1]));
  };
  // v386: the Buried Streets' tombs: pull each sealed tomb's lever (walking to it), nearest first; until(): stop once true
  function openTombs(until = () => false) {
    const tried = new Set();   // a lever that would not move is not tried again (never loops)
    for (;;) {
      if (until() || ended()) return;
      const d = steps(MAPS.mine.grid, pos[0], pos[1]);
      const next = (MINE.features?.tombs || []).filter((t) => t.lever && !tried.has(t) && MAPS.mine.grid[t.lever.y][t.lever.x] === TOMB.lever && DIRS.some(([a, b]) => d[t.lever.y + b]?.[t.lever.x + a] >= 0))
        .sort((A, B) => Math.hypot(A.lever.x - pos[0], A.lever.y - pos[1]) - Math.hypot(B.lever.x - pos[0], B.lever.y - pos[1]))[0];
      if (!next) return;
      tried.add(next); use(next.lever.x, next.lever.y);
    }
  }
  function openChests() {
    const d = steps(MAPS.mine.grid, pos[0], pos[1]);
    for (const c of Object.values(MINE.chests)) if (DIRS.some(([a, b]) => d[c.y + b]?.[c.x + a] >= 0)) { const s = standBy(c.x, c.y); if (s) { walk(s[2]); pos = [s[0], s[1]]; } openChest(c.x, c.y); clock(MODEL.climb); }
  }
  const wayOpen = () => MINE.exits.length > 0 || MAPS.mine.grid.flat().some((t) => t === '!' || t === SINKHOLE);
  const find = (t) => { const out = []; MAPS.mine.grid.forEach((row, y) => row.forEach((c, x) => { if (c === t) out.push([x, y]); })); return out; };
  const slain = (m, extra = {}) => emit('monster:slain', { kind: m.kind, x: m.x, y: m.y, map: 'mine', ...extra });

  function playFloor() {
    fell = false;
    const type = here.type, gone = () => fell || S.hp <= 0;
    if (MINE.special === 'landmark') {
      const fire = find(CAMPFIRE.tile)[0];
      if (fire && S.hp < S.maxHp * MODEL.restBelow) use(fire[0], fire[1]);
    } else if (MINE.special === 'guardian') {
      const boss = slimes.find((m) => m.boss); if (boss) { fight(boss); if (gone()) return; slain(boss); }
      for (const m of [...slimes]) { fight(m); if (gone()) return; }
    } else {
      const others = [...slimes];
      if (type === 'clear') { for (const m of others) { fight(m); if (gone()) return; } emit('mine:cleared'); }
      else if (type === 'hoard') { const k = slimes.find((m) => m.keeper); if (k) { fight(k); if (gone()) return; slain(k, { keeper: true }); } }
      else if (type === 'key') { const k = slimes.find((m) => m.key); if (k) { fight(k); if (gone()) return; slain(k, { key: true }); } const h = find(KEY.hatch)[0]; if (h) use(h[0], h[1]); }
      else if (type === 'miner') { const m = find(MINER)[0]; if (m) use(m[0], m[1]); }
      else if (type === 'tomb') openTombs(() => { const d = steps(MAPS.mine.grid, pos[0], pos[1]); return MINE.exits.some((e) => DIRS.some(([a, b]) => d[e.y + b]?.[e.x + a] >= 0)); });
      else if (type && !PLAYED.has(type) && !MINE.exits.length) {   // solved in MODEL.puzzle seconds, its way opening as the engine's fallback opens it
        run.unplayed++; clock(MODEL.puzzle);
        const spots = walkable(MAPS.mine.grid); if (spots.length) openExits(...along(spots, 0.8, Math.random).slice(0, 2));
      }
      // the rest of the floor's creatures: some fought on the way, the others pass by
      const left = [...slimes], fought = Math.round(left.length * POL.fight);
      for (const [i, m] of left.sort(() => Math.random() - 0.5).entries()) { if (i < fought) fight(m); else if (Math.random() < MODEL.passBy) hurt(Math.max(1, Math.round(m.dmg) - P.def)); if (gone()) return; }
      // rocks until the way down shows (the greedy player also takes every ore rock in reach)
      const skip = new Set();   // a rock it could not work at (never loops on one)
      while (!ended() && !wayOpen()) {
        openChests();   // a chest in reach is opened (one may stand in the way: a chest is cleared, not climbed)
        const r = reachableRocks().find(([x, y]) => !skip.has(`${x},${y}`));
        if (!r) { stuck('no rock in reach and no way down'); break; }
        const got = mineRock(r[0], r[1]);
        if (got === 'fell' || run.end) return;
        if (!got) skip.add(`${r[0]},${r[1]}`);
      }
      const worth = ([x, y]) => (ITEMS[ROCKS[MAPS.mine.grid[y][x]]?.item]?.sell || 0);
      if (POL.ore) { openTombs(); openChests(); }   // greed opens every tomb for its chest and seam
      if (POL.ore) for (const [x, y] of reachableRocks().filter((r) => ROCKS[MAPS.mine.grid[r[1]][r[0]]]?.item !== 'stone' && worth(r) >= (POL.worth || 0)).sort((a, b) => worth(b) - worth(a)).slice(0, POL.ore)) {
        if (ended() || mineRock(x, y) === 'fell' || run.end) return;
      }
    }
    if (ended()) return;
    // the way on: a shaft or a sinkhole if that is all there is, else the marked ladder this player prefers
    const shaft = find('!')[0], hole = find(SINKHOLE)[0];
    if (!MINE.exits.length && (shaft || hole)) { const [x, y] = shaft || hole; if (shaft) run.shafts++; use(x, y); clock(MODEL.climb); return; }
    const pick = [...MINE.exits].sort((a, b) => rank(a.type) - rank(b.type))[0] || (find('L')[0] && { x: find('L')[0][0], y: find('L')[0][1] });   // v390: an unmarked ladder (a zone without floor types)
    if (!pick) { stuck('no ladder to take'); return; }
    if (FLOORS[pick.type]?.drop) run.shafts++;
    use(pick.x, pick.y); clock(MODEL.climb);
  }
  // a run that cannot go on says where and why (a model gap or a floor with no way on: either is worth a look)
  const stuck = (why) => { if (run.end) return; run.end = 'stuck'; run.stuckAt = { why, floor: MINE.floor, type: here.type, special: MINE.special, exits: MINE.exits.map((e) => e.type), ladder: MINE.ladder, grid: MAPS.mine.grid.map((r) => r.join('')) }; };
  const rank = (t) => { const i = POL.prefer.indexOf(t); return i < 0 ? 99 : i; };
  const band = () => (run.bands[MINE.band || '-'] ||= { floors: 0, minutes: 0, damage: 0, gold: 0, rocks: 0, rockList: [] });

  enterMine(from, zone);
  while (!ended()) {
    const b = band(), f0 = MINE.floor, gold0 = ORE_VALUE(S.bag);
    floorStart = { time: S.time, hp: S.hp };
    stood = 0; busy = 0; run.rocksHere = 0;
    const gusty = MINE.gust && { ...MINE.gust }, edgeHurt = zoneOf(zone).bands?.of(MINE.floor)?.ledge?.hurt ?? 0.05;
    const shaking = MINE.tremor && { ...MINE.tremor };   // v387: this floor's tremors (the floor may change in playFloor)
    clock(ventLines().length * 0.5 * MODEL.ventWait);   // v391: waiting out the vents on the way
    playFloor();
    if (gusty && !run.end) {   // v392: a gust while you stand near an edge, missed, puts you over it: a floor to climb again
      const secs = (S.time - floorStart.time) / 2, every = (gusty.every[0] + gusty.every[1]) / 2, standing = Math.min(1, busy / Math.max(1, secs));
      for (let i = 0, n = Math.floor(secs / every + Math.random()); i < n && S.hp > 0; i++) if (Math.random() < standing * MODEL.nearEdge && Math.random() > MODEL.dodge) { hurt(Math.round(S.maxHp * edgeHurt)); clock(secs); run.falls++; }
      ended();
    }
    if (shaking && !run.end) {   // one stone of each tremor falls where you stand: it hits if you are standing still then and miss its shadow
      const secs = (S.time - floorStart.time) / 2, every = (shaking.every[0] + shaking.every[1]) / 2, standing = Math.min(1, busy / Math.max(1, secs));
      for (let i = 0, n = Math.floor(secs / every + Math.random()); i < n && S.hp > 0; i++) if (Math.random() < standing && Math.random() > MODEL.dodge) { hurt(Math.round(S.maxHp * shaking.hurt)); run.stones++; }
      ended();
    }
    b.rocks += run.rocksHere; b.rockList.push(run.rocksHere);
    b.floors++; b.minutes += S.time - floorStart.time; b.damage += Math.max(0, floorStart.hp - S.hp); b.gold += ORE_VALUE(S.bag) - gold0;
    if (MINE.floor === f0 && !run.end) stuck('took the way down but stayed');
    run.deepest = Math.max(run.deepest, MINE.floor);
    pos = [2, 1];
  }
  run.gold = ORE_VALUE(S.bag) - ORE_VALUE(bag0);
  run.maxHp = S.maxHp;
  return run;
}

// ---- Many runs, and the report ----
const pct = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
export function summarise(runs) {
  const deep = runs.map((r) => r.deepest), ends = {}, bands = {};
  for (const r of runs) {
    ends[r.end] = (ends[r.end] || 0) + 1;
    for (const [id, b] of Object.entries(r.bands)) { const t = (bands[id] ||= { floors: 0, minutes: 0, damage: 0, gold: 0, rocks: 0, rockList: [] }); for (const k of Object.keys(t)) if (k === 'rockList') t[k].push(...b[k]); else t[k] += b[k]; }
  }
  return { runs: runs.length, median: pct(deep, 0.5), p25: pct(deep, 0.25), p75: pct(deep, 0.75), best: Math.max(...deep), ends, bands,
    gold: Math.round(runs.reduce((s, r) => s + r.gold, 0) / runs.length), caught: runs.reduce((s, r) => s + r.caught, 0) / runs.length,
    shafts: runs.reduce((s, r) => s + r.shafts, 0) / runs.length, afflicted: runs.reduce((s, r) => s + (r.afflicted || 0), 0) / runs.length, stones: runs.reduce((s, r) => s + (r.stones || 0), 0) / runs.length, falls: runs.reduce((s, r) => s + (r.falls || 0), 0) / runs.length, unplayed: runs.reduce((s, r) => s + r.unplayed, 0), maxHp: runs[0]?.maxHp };
}
export function report(results, { zone, from, gear }) {
  const L = [`# Delve report: ${zoneOf(zone).name} from floor ${from}`, '',
    `Gear **${gear}** (${JSON.stringify(GEAR[gear])}). One descent a day from 9 am; each run ends when the day, health (food eaten below ${MODEL.eatBelow * 100}%) or energy runs out. Floors, creatures, ladders and their rules are the game's; the player is modelled: ${JSON.stringify(MODEL)}.`, ''];
  for (const [policy, s] of Object.entries(results)) {
    L.push(`## The ${policy} player (${s.runs} runs)`, '',
      `Deepest floor: median **${s.median}** (middle half ${s.p25} to ${s.p75}, best ${s.best}). Runs ended by: ${Object.entries(s.ends).map(([k, v]) => `${k} ${v}`).join(', ')}. Ore, gems and chest loot a run: ${s.gold}g. Shafts taken a run: ${s.shafts.toFixed(1)}; debuffs taken: ${(s.afflicted || 0).toFixed(1)}; caught by sinking sand: ${s.caught.toFixed(2)}; hit by tremor stones: ${(s.stones || 0).toFixed(2)}; blown off a ledge: ${(s.falls || 0).toFixed(2)}.${s.unplayed ? ` Floors of types it does not play (solved in ${MODEL.puzzle} s each): ${s.unplayed}.` : ''}`, '',
      '| Band | Floors played | Minutes a floor | Rocks broken a floor (worst tenth) | Health lost a floor | Ore a floor |', '|---|---|---|---|---|---|');
    for (const [id, b] of Object.entries(s.bands)) L.push(`| ${id} | ${b.floors} | ${(b.minutes / b.floors).toFixed(1)} | ${(b.rocks / b.floors).toFixed(0)} (${pct(b.rockList, 0.9)}) | ${(b.damage / b.floors).toFixed(1)} (${((b.damage / b.floors / s.maxHp) * 100).toFixed(0)}%) | ${Math.round(b.gold / b.floors)}g |`);
    L.push('');
  }
  return L.join('\n');
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop());
if (isMain) {
  const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i < 0 ? d : argv[i + 1]; };
  const zone = opt('zone', 'cavern'), from = +opt('from', 1), runs = +opt('runs', 40), gear = opt('gear', 'mid'), start = +opt('start', 540);
  const policies = opt('policy', 'both') === 'both' ? ['fast', 'greedy'] : [opt('policy')];
  const results = {};
  for (const policy of policies) results[policy] = summarise(Array.from({ length: runs }, (_, i) => delve({ zone, from, policy, gear, start, day: 1 + (i % 28) })));
  const md = report(results, { zone, from, gear });
  if (opt('out')) writeFileSync(opt('out'), md); else console.log(md);
  if (opt('json')) writeFileSync(opt('json'), JSON.stringify(results, null, 1));
}
