#!/usr/bin/env node
// Roadmap 136c: the first day, measured. A new farmer who does what the screen points at: the guided first day's
// arrow (systems/guide.js), then each day's goal in the corner (systems/firstweek.js), plus the chores the game
// teaches (water what is dry, harvest what is ripe, ship it before bed), and a look in at Fenn's for seeds on any
// visit to town. Unlike tools/balance.mjs it walks: every move is a real path over the map's tiles at the farmer's
// walking speed, and every tool use takes its swing's time plus a new player's pause, all on the real clock.
//
// Usage (repo root, Node 22+):
//   node tools/firstday.mjs            the report for one new farm on the new-game layout
//   node tools/firstday.mjs --days 7   play more days
// tests/firstday.test.mjs holds the result to targets from Stardew Valley's first days.
import { pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';

const SRC = resolve(dirname(new URL(import.meta.url).pathname), '../src');
const load = (p) => import(pathToFileURL(`${SRC}/${p}`).href);
for (const s of ['journal', 'buildings', 'layouts', 'player', 'clock', 'farming', 'seeds', 'forage', 'economy', 'npcs', 'skills', 'firstweek', 'guide', 'tips', 'weather', 'clearing', 'town', 'mine'])
  await load(`systems/${s}.js`);
const { G } = await load('core/game.js');
const { emit, on } = await load('core/events.js');
const { runUpdaters } = await load('core/registry.js');
const { settle } = await load('core/landing.js');
const { finish: endCutscene } = await load('systems/cutscene.js');
const { newState } = await load('core/state.js');
const { T, TICK, DIRS } = await load('core/constants.js');
const { MAPS } = await load('data/maps.js');
const { CROPS } = await load('data/crops.js');
const { HOTBAR } = await load('data/hotbar.js');
const { SWINGS: ANIM } = await load('data/animation.js');
const { NEW_FARM_LAYOUT } = await load('data/layouts.js');
const { SHOPS } = await load('data/town.js');
const { act } = await load('systems/interact.js');
const { sleep } = await load('systems/days.js');
const { placePlayer, tileOf, blocked } = await load('systems/world.js');
const { buy, shipAll, inSeason } = await load('systems/economy.js');
const { guideLine, aimAt } = await load('systems/guide.js');
const { weekGoal, weekAim, checkWeek } = await load('systems/firstweek.js');
const { exitToward, doorOf } = await load('systems/wayfind.js');
const { NPCRT, startTalk } = await load('systems/npcs.js');
const { openToday } = await load('systems/town.js');

export const WALK = 62;       // px a second, systems/player.js SPEED
// Real seconds a new player takes over each action besides the swing: reading the line, finding the slot, lining up.
// Stardew's first morning sets it: a new player has 15 parsnips cleared, tilled, sown and watered (about 50 actions
// with the walking) by about 8:00, two game hours or 84 real seconds at Stardew's 7 seconds a 10 minutes: some 1.7 s
// an action, of which the swing is about 0.3.
export const PAUSE = 1.4;
const GAME_PER_SEC = 10 / TICK;   // game minutes a real second
const realToGame = (s) => s * GAME_PER_SEC;
const SWING = { hoe: ANIM.hoe.dur, seeds: ANIM.seed.dur, can: ANIM.can.dur };
const S = () => G.S;

on('cutscene:start', () => endCutscene());

// ---- moving ----
const free = (map, tx, ty) => { const row = MAPS[map].grid[ty]; return !!row && tx >= 0 && tx < row.length && !blocked(tx * T + 8, ty * T + 12, undefined, map); };
// Tiles walked from (sx, sy) to the nearest tile in `goal` (a Set of "x,y"), or null. Breadth first, four ways.
function steps(map, sx, sy, goal) {
  const seen = new Set([`${sx},${sy}`]); let edge = [[sx, sy]], n = 0;
  while (edge.length) {
    const next = [];
    for (const [x, y] of edge) {
      if (goal.has(`${x},${y}`)) return { n, x, y };
      for (const [dx, dy] of Object.values(DIRS)) {
        const k = `${x + dx},${y + dy}`;
        if (!seen.has(k) && (goal.has(k) || free(map, x + dx, y + dy))) { seen.add(k); next.push([x + dx, y + dy]); }
      }
    }
    edge = next; n++;
    if (n > 4000) break;
  }
  return null;
}
const spend = (mins) => { S().time += mins; };
const walkTiles = (n) => spend(realToGame((n * T) / WALK));

// Walks to stand beside (tx, ty), facing it; true if it could.
function reach(tx, ty) {
  const s = S(), me = tileOf(s.x, s.y), goal = new Set();
  for (const [dir, [dx, dy]] of Object.entries(DIRS)) if (free(s.map, tx - dx, ty - dy)) goal.add(`${tx - dx},${ty - dy}`);
  if (goal.has(`${me.tx},${me.ty}`)) { face(tx, ty); return true; }
  const p = steps(s.map, me.tx, me.ty, goal);
  if (!p) return false;
  walkTiles(p.n);
  placePlayer(s.map, p.x, p.y, s.dir); face(tx, ty);
  return true;
}
function face(tx, ty) { const s = S(), me = tileOf(s.x, s.y); s.dir = Object.entries(DIRS).find(([, [dx, dy]]) => me.tx + dx === tx && me.ty + dy === ty)?.[0] || s.dir; }

// Walks onto an exit tile and through it.
function through(tx, ty) {
  const s = S(), me = tileOf(s.x, s.y), p = steps(s.map, me.tx, me.ty, new Set([`${tx},${ty}`]));
  const e = MAPS[s.map].exits?.[`${tx},${ty}`];
  if (!p || !e) return false;
  walkTiles(p.n);
  placePlayer(e.to, e.x, e.y, e.dir);
  emit('map:changed', e.to);
  return true;
}
// Goes to another map by the fewest map changes.
function goTo(map) {
  for (let i = 0; i < 12 && S().map !== map; i++) { const e = exitToward(S().map, map); if (!e || !through(e.tx, e.ty)) return false; }
  return S().map === map;
}

// ---- doing ----
function use(item, tx, ty) {
  if (!reach(tx, ty)) return false;
  S().slot = HOTBAR.indexOf(item);
  G.anim = null;
  act({ tx, ty });
  settle('you');   // v425: the swing lands (core/landing.js)
  G.talking = null;
  spend(realToGame((SWING[item] || 0.3) + PAUSE));
  return true;
}
const soil = (x, y) => S().soil[`${x},${y}`];
const crops = () => Object.entries(S().soil).filter(([, t]) => t.crop).map(([k, t]) => [...k.split(',').map(Number), t]);
const ripe = (t) => t.crop && !t.crop.dead && t.crop.age >= (t.crop.need || CROPS[t.crop.type].days);
const growable = () => Object.keys(S().seeds).filter((k) => S().seeds[k] > 0 && inSeason(k));
function refill() { const w = aimAt('well', S()); if (!w || !use('can', w.tx, w.ty)) return false; return S().water > 0; }
function findTile(map, test) { let at = null; MAPS[map].grid.forEach((row, y) => [...row].forEach((c, x) => { if (!at && test(c)) at = { tx: x, ty: y }; })); return at; }
function water(x, y) { if (!(S().water > 0) && !refill()) return false; return use('can', x, y); }
function plantOne(x, y) { const k = growable()[0]; if (!k) return false; S().seedSel = k; return use('seeds', x, y); }

// The guided first day's field: its arrow says where, its action what (systems/guide.js).
function guidedField(out) {
  for (let i = 0; i < 200; i++) {
    const l = guideLine();
    if (!l || l.id !== 'farm') break;
    const a = l.aim; if (!a) break;
    const before = JSON.stringify([S().soil, S().water]);
    if (/fill/.test(l.say) || /can is empty/.test(l.say)) use('can', a.tx, a.ty);
    else if (/Till|hoe/.test(l.say)) use('hoe', a.tx, a.ty);
    else if (/Water|can/.test(l.say)) use('can', a.tx, a.ty);
    else plantOne(a.tx, a.ty);
    if (JSON.stringify([S().soil, S().water]) === before) { out.stuck = l.say; break; }
  }
  if (!out.fieldAt) out.fieldAt = S().time;
}

// Neighbours stand where their day puts them now (they are not walked minute by minute here).
function settleNeighbours() { NPCRT.forEach((n) => { n.snap = true; }); runUpdaters(0.016); }
function hello(out) {
  settleNeighbours();
  const s = S(), me = tileOf(s.x, s.y);
  const near = NPCRT.filter((n) => n.visible && !n.inside && n.map === s.map).sort((a, b) => { const p = tileOf(a.x, a.y), q = tileOf(b.x, b.y); return Math.hypot(p.tx - me.tx, p.ty - me.ty) - Math.hypot(q.tx - me.tx, q.ty - me.ty); });
  for (const n of near) { const t = tileOf(n.x, n.y); if (reach(t.tx, t.ty)) { startTalk(n); G.talking = null; spend(realToGame(4 + PAUSE)); out.helloAt ??= { day: s.day, time: s.time, who: n.id }; checkWeek(); return true; } }
  return false;
}

// Fenn's: on any visit to town while it is open, seeds for the field with what is spare (half the gold, at most 15).
function shop(out) {
  const s = S(), st = SHOPS.store;
  if (!openToday('store') || s.time < st.open || s.time >= st.close) return false;
  const door = doorOf('town', '(') || findTile('town', (c) => c === '(');
  if (!door || !reach(door.tx, door.ty)) return false;
  emit(st.ui);   // the counter's dialog (the guide's shop step is done by it)
  spend(realToGame(8));   // browsing the counter
  const k = Object.keys(CROPS).filter((c) => (CROPS[c].shop || 'store') === 'store' && !CROPS[c].crafted && inSeason(c) && CROPS[c].days <= 6).sort((a, b) => CROPS[a].seed - CROPS[b].seed)[0];
  const n = k ? Math.min(15, Math.floor(s.gold / 2 / CROPS[k].seed)) : 0;
  if (n > 0 && buy(k, n)) { out.boughtAt ??= { day: s.day, time: s.time, what: `${n} ${k}`, gold: CROPS[k].seed * n }; return true; }
  return false;
}

// The farm chores the game teaches, as far as the energy goes: harvest the ripe, water the dry, sow the empty soil.
function chores() {
  if (!goTo('farm')) return;
  for (const [x, y, t] of crops()) if (ripe(t)) use('hoe', x, y);
  for (const [k, t] of Object.entries(S().soil)) { const [x, y] = k.split(',').map(Number); if (!t.crop && growable().length) plantOne(x, y); }
  for (let i = 0; growable().length && i < 30 && S().energy > 20; i++) {   // seeds left: till beside the field and sow
    const a = nextGrass(); if (!a) break;
    use('hoe', a.tx, a.ty); if (!soil(a.tx, a.ty)) break; plantOne(a.tx, a.ty);
  }
  for (const [x, y, t] of crops()) if (!t.w && !t.crop.dead && !ripe(t) && S().energy >= 2) water(x, y);
}
// Grass beside the field: the guide's own choice of where to till next.
const nextGrass = () => aimAt('till', S());

function shipAndBed(out) {
  if (!goTo('farm')) return;
  const bin = doorOf('farm', 'B');
  const before = S().bin;
  if (bin && reach(bin.tx, bin.ty)) { shipAll({ quiet: true }); spend(realToGame(2 + PAUSE)); }
  if (S().bin > before && !out.firstShip) out.firstShip = { day: S().day, time: S().time, gold: S().bin };
  checkWeek();
  const door = doorOf('farm', 'D');
  if (door) reach(door.tx, door.ty);
}

// The corner goal for today, followed the way its arrow points (systems/firstweek.js weekAim).
function followGoal(out) {
  for (let i = 0; i < 20; i++) {
    const g = weekGoal(); if (!g) return;
    if (g.id === 'hello') { if (!hello(out)) { if (!goTo('village') || !hello(out)) return; } continue; }
    if (g.id === 'sell') { shipAndBed(out); return; }
    if (g.id === 'town') { if (!goTo('town')) return; checkWeek(); continue; }
    if (g.id === 'hollow') return;   // the cave: the first day's measure ends before the mine
    const a = weekAim(); if (!a) return;
    if (MAPS[S().map].exits?.[`${a.tx},${a.ty}`]) { through(a.tx, a.ty); continue; }
    if (g.id === 'wild') { const f = (S().forage || []).find((q) => q.x === a.tx && q.y === a.ty); if (f && reach(a.tx, a.ty)) { act({ tx: a.tx, ty: a.ty }); spend(realToGame(1 + PAUSE)); } checkWeek(); if (weekGoal()?.id === 'wild') return; continue; }
    if (g.id === 'plant' || g.id === 'water') { chores(); checkWeek(); if (weekGoal()?.id === g.id) return; continue; }
    return;
  }
}

// A seeded stand-in for Math.random while a run plays, so a run can be replayed (mulberry32).
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Plays a new farm on the new-game layout for `days` days and returns what it measured.
// strict: only what the screen points at (the guide, then the corner goal): no visit to town before its goal asks.
export async function firstDays({ days = 5, layout = NEW_FARM_LAYOUT, seed = 1, strict = false } = {}) {
  const real = Math.random; Math.random = seeded(seed);
  try { return await play(days, layout, strict); } finally { Math.random = real; }
}

async function play(days, layout, strict) {
  G.S = newState(); G.paused = false; G.lock = false; G.fishing = null; G.cut = null;
  S().layout = layout; (await load('systems/layouts.js')).startLayout(S());
  S().profile = { name: 'Ash', farm: 'Test' };
  emit('game:reset'); emit('game:loaded');
  S().firstWeek.arrived = true;
  const end = { map: 'farm', x: 3, y: 4, dir: 'down' };   // the opening scene ends at the farmhouse door (data/cutscenes.js)
  placePlayer(end.map, end.x, end.y, end.dir); emit('map:changed', 'farm');
  const out = { start: S().time, startGold: S().gold, startEnergy: S().energy, days: [] };
  const toTown = () => { goTo('town'); checkWeek(); };

  for (let d = 1; d <= days; d++) {
    if (d === 1) {
      guidedField(out);
      out.energyAfterField = S().energy;
      goTo('village'); hello(out);
      if (!strict || guideLine()?.id === 'shop') {   // the guide's step to Fenn's (the curious farmer would go anyway)
        toTown();
        out.inTown = S().time; out.inTownDay = 1;
        if (S().time < SHOPS.store.open) S().time = SHOPS.store.open;   // looks round town till Fenn's opens
        shop(out);
        chores();   // the seeds just bought go in
      }
      out.doneDay1 = S().time; out.energyDay1 = S().energy;
    } else {
      chores();
      followGoal(out);
      const short = !growable().length && S().gold >= 100;   // out of seeds: back to Fenn's
      if (S().map === 'town' && !out.inTown) { out.inTown = S().time; out.inTownDay = S().day; }
      if ((strict ? S().map === 'town' : !out.boughtAt || short) && openToday('store') && S().time < SHOPS.store.close - 60) { toTown(); if (S().time < SHOPS.store.open) S().time = SHOPS.store.open; shop(out); chores(); }
    }
    shipAndBed(out);
    out.days.push({ day: S().day, done: S().time, energy: S().energy, gold: S().gold, crops: crops().length, weather: S().weather });
    const earned = S().earned || 0;
    sleep(false);
    if ((S().earned || 0) > earned && !out.firstPay) out.firstPay = { day: S().day, gold: S().earned - earned };
    checkWeek();
  }
  out.goals = { ...S().firstWeek.done };
  out.endGold = S().gold;
  return out;
}

const clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;
const median = (a) => { const b = a.filter((x) => x != null).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const worst = (a) => (a.some((x) => x == null) ? null : Math.max(...a));
function report(all, days) {
  const col = (f) => all.map(f), t = (a) => (median(a) == null ? 'never' : `${clock(median(a))} (latest ${worst(a) == null ? 'never' : clock(worst(a))})`);
  const dy = (a) => (median(a) == null ? 'never' : `day ${median(a)} (latest ${worst(a) ?? 'never'})`);
  const lines = ['| Measure | Result |', '|---|---|',
    `| Field planted and watered (the guide) | ${t(col((r) => r.fieldAt))} |`,
    `| First hello, day one | ${t(col((r) => (r.helloAt?.day === 1 ? r.helloAt.time : null)))} |`,
    `| First in town | ${dy(col((r) => r.inTownDay))} |`,
    `| First thing bought at Fenn's | ${dy(col((r) => r.boughtAt?.day))}: ${all[0].boughtAt?.what || 'nothing'} |`,
    `| Energy left after day one | ${median(col((r) => r.energyDay1))} of ${all[0].startEnergy} (lowest ${Math.min(...col((r) => r.energyDay1))}) |`,
    `| First crop shipped | ${dy(col((r) => r.firstShip?.day))} |`,
    `| First sale paid | morning of ${dy(col((r) => r.firstPay?.day))} |`,
    `| Gold after day ${days} | ${median(col((r) => r.endGold))}g (start ${all[0].startGold}g) |`];
  if (all.some((r) => r.stuck)) lines.push('', `The guide's field stopped short: ${[...new Set(all.map((r) => r.stuck).filter(Boolean))].join('; ')}`);
  return lines.join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? +process.argv[i + 1] : d; };
  const days = arg('days', 7), runs = arg('runs', 5), curious = [], strict = [];
  for (let i = 1; i <= runs; i++) { curious.push(await firstDays({ days, seed: i })); strict.push(await firstDays({ days, seed: i, strict: true })); }
  console.log(`# The first days, measured\n\nNew farmers on the ${NEW_FARM_LAYOUT} layout, ${runs} farms each, median and latest. Both do what the screen points at (the guide, then the corner goal) and the chores it teaches.\n`);
  console.log(`## Curious: also walks on to town on the first morning, as Stardew's new players find the shop\n\n${report(curious, days)}\n`);
  console.log(`## Strict: goes only where the screen points\n\n${report(strict, days)}`);
}
