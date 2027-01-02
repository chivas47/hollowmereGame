// 239: the Duskmarch half of the delve simulator. tools/delve.mjs goes down floors; these are open places with a way
// through them, so a run here is a list of legs (reach the stone, cut the root of the Combs, light the three lamps),
// and the report says how many runs did each, what it cost, and where the others ended.
//
// The places are the game's own: their maps, creatures, waves, wasps, sinking tussocks, spikes, lamps and gates all run
// in the game's systems while the player walks tile by tile. What is modelled is the player: MODEL (tools/delver.mjs)
// and WAYS below. A creature's touch in the game is not used; a fight costs what the model says, as it does in delve.
//
//   node tools/delve.mjs --zone briarwild                    20 visits each of the fast and the greedy player
//   node tools/delve.mjs --zone crypt --runs 40 --gear mid
//   node tools/delve.mjs --zone duskmarch                    every place in turn
//   node tools/delve.mjs --zone dunes --gear mid             276: the three discs in one ride; or --zone sunvault, or sunstair (279)
import { G } from '../src/core/game.js';
import { newState } from '../src/core/state.js';
import { END, T } from '../src/core/constants.js';
import { runUpdaters } from '../src/core/registry.js';
import { emit, on } from '../src/core/events.js';
import '../src/systems/layouts.js';   // first, as main.js has it
import { MAPS, SOLID } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { DUSK_EXITS, WEED } from '../src/data/duskmarch.js';
import { BRIARWILD as B, ROOTS, TUSSOCK, within } from '../src/data/briarwild.js';
import { CATA, BARROW, SCONCES, STONE, SPIKES, CRUMBLE, spikeUp } from '../src/data/catacombs.js';
import { YARD } from '../src/data/mournfield.js';
import { placePlayer } from '../src/systems/world.js';
import '../src/systems/clock.js';
import { slimes, untouchable } from '../src/systems/monsters.js';
import { finish as endScene } from '../src/systems/cutscene.js';
import { cutWeed } from '../src/systems/duskmarch.js';
import * as briar from '../src/systems/briarwild.js';
import * as cata from '../src/systems/catacombs.js';
import * as yard from '../src/systems/graveyard.js';
import * as dunes from '../src/systems/dunes.js';
import { DUNES, VAULT } from '../src/data/dunes.js';
import * as stair from '../src/systems/sunstair.js';   // 279
import { STAIR } from '../src/data/sunstair.js';
import { speedMult } from '../src/systems/buffs.js';
import { recalcStats } from '../src/systems/upgrades.js';
import '../src/systems/professions.js';
import { levelFor } from '../src/data/skills.js';
import { lairPace, MODEL, GEAR, POLICIES, farmer, oreValue, pct } from './delver.mjs';

// What is assumed about the player beyond MODEL (game seconds; tiles).
export const WAYS = {
  stride: 0.28,    // s a tile: 62 px a second. The way is walked tile by tile here, turns and all, so MODEL.walk's 1.4 is not added
  explore: 0.5,    // the first way to a place nobody has shown you: this much of its length again in wrong turns
  weed: 0.4,       // s to cut a clump of weeds in the way
  engage: 1.6,     // a creature this near is fought or passed
  passFor: 8,      // s until one you passed can catch you again
  crowd: 3,        // while you fight one, each other this near lands `share` of the hits it would alone
  share: 0.3,
  falter: 0.02,    // chance a tile, on ground that falls, of stopping too long on it
  falseWay: 0.5,   // chance of trying each false way before the true one
  misread: 0.15,   // chance of getting one step of a riddle (the rhyme, the watches) wrong, the first time
  look: 3,         // s to read a stone or a tomb
  lure: 4,         // 279: s to turn the light back on and draw the Sunless King over it
  use: 0.6,        // s to use a thing: a lamp, a lever, a chest
};
const DT = 0.1, DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

let current = null;
on('cutscene:start', () => endScene());   // 319: nobody is watching: a boss's scene is over at once, or its ticks would hold the world
on('player:fainted', () => { if (current) current.fainted = true; });

class Over extends Error {}   // thrown to leave a trip from anywhere in it: run.end says why

function trip(place, { policy, gear, day, start }) {
  const P = GEAR[gear], POL = POLICIES[policy], S = (G.S = newState());
  Object.assign(S, { day, time: start ?? place.start, energy: P.energy, weapon: P.weapon, weather: 'sun' });
  Object.assign(G, { paused: false, cut: null, P2: null, clockAcc: 0, dialog: { you: false, p2: false } });
  while (levelFor(S.skills.combat) < P.combat) S.skills.combat += 10;   // the game works health out from the skill
  slimes.length = 0; emit('game:reset'); emit('game:loaded'); recalcStats(); S.hp = S.maxHp;
  const run = { place: place.id, policy, gear, end: null, food: P.food, afflicted: 0, fainted: false, legs: [], maxHp: S.maxHp, fought: 0, hazards: 0 };
  current = run;
  const bag0 = oreValue(S.bag), me = farmer(P, S, run);
  let secs = 0, leg = null; const passed = new Map();
  const over = (why) => { run.end = why; throw new Over(why); };
  const check = () => { if (S.hp <= 0 || run.fainted) over('health'); if (S.time >= END) over('day'); };
  const pos = () => [Math.floor(S.x / T), Math.floor(S.y / T)];
  const grid = () => MAPS[S.map].grid;
  const lose = (n) => { me.hurt(n); check(); };
  function tick(s) {   // the game's own systems run; its creatures move, but hurt only by the model
    for (let left = s; left > 1e-9; left -= DT) { G.hurtT = 9; runUpdaters(Math.min(DT, left)); secs += Math.min(DT, left); }
    if (S.hp < S.maxHp * MODEL.eatBelow) me.eat();
    check();
  }

  function fight(m) {
    run.fought++; if (leg) leg.fought++;
    for (let t = 0; slimes.includes(m); t += 0.5) {
      if (t > 300) over('stuck');
      if (m.shade) return;   // 279
      if (!untouchable(m)) m.hp -= me.dpsNow() * lairPace(m.kind) * 0.5;
      const others = slimes.filter((o) => o !== m && !untouchable(o) && Math.hypot(o.x - S.x, o.y - S.y) < WAYS.crowd * T);
      if (m.hp <= 0) slimes.splice(slimes.indexOf(m), 1);
      if (Math.random() < MODEL.exposure * 0.5) me.blow(m);
      me.signature(m, 0.5);   // 263
      for (const o of others) if (Math.random() < MODEL.exposure * 0.5 * WAYS.share) me.blow(o);
      check(); tick(0.5);
    }
  }
  const beat = (list) => { for (let m; (m = slimes.find((o) => list().includes(o)));) fight(m); };
  function meet() {   // whoever is upon you is fought, or passed and may land one
    for (const m of [...slimes]) {
      if (!slimes.includes(m) || untouchable(m) || (passed.get(m) ?? -1) > secs || Math.hypot(m.x - S.x, m.y - S.y) > WAYS.engage * T) continue;
      if (m.boss || Math.random() < POL.fight) fight(m);
      else { passed.set(m, secs + WAYS.passFor); if (Math.random() < MODEL.passBy) { me.blow(m); check(); } }
    }
  }

  // ---- walking ----
  const open = (x, y) => { const t = grid()[y]?.[x]; return t !== undefined && t !== TILE.exit && !MAPS[S.map].exits?.[`${x},${y}`] && (t === WEED || !SOLID.has(t)); };
  function ways(from = pos()) {   // steps from where you stand to every tile you can walk to, and the tile before each
    const seen = new Map([[from.join(), { d: 0, from: null, at: from }]]), q = [from];
    for (let i = 0; i < q.length; i++) { const [x, y] = q[i], d = seen.get(q[i].join()).d; for (const [a, b] of DIRS) { const n = [x + a, y + b]; if (!seen.has(n.join()) && open(...n)) { seen.set(n.join(), { d: d + 1, from: q[i], at: n }); q.push(n); } } }
    return seen;
  }
  function step([x, y]) {   // one tile on; false if the game put you somewhere else
    if (grid()[y][x] === WEED) { tick(WAYS.weed); cutWeed(S.map, x, y); }
    if (grid()[y][x] === SPIKES && grid()[pos()[1]][pos()[0]] !== SPIKES) spikes(x);
    const map = S.map, frail = [TUSSOCK, CRUMBLE].includes(grid()[y][x]);
    S.x = x * T + 8; S.y = y * T + 12;
    tick(WAYS.stride / Math.max(0.2, speedMult()));
    if (S.map === map && pos().join() === `${x},${y}` && frail && Math.random() < WAYS.falter) tick(0.7);
    if (S.map !== map || pos().join() !== `${x},${y}`) { if (frail) hazard(map === 'crypt' ? CATA.gallery.dmg : B.fen.dmg); return false; }
    meet();
    return S.map === map && pos().join() === `${x},${y}`;
  }
  const hazard = (dmg) => { run.hazards++; if (leg) leg.hazards++; lose(Math.max(1, dmg - P.def)); };
  function spikes(x) {   // wait for the gap that carries you across, or misjudge it and take a plate or two
    const { rect: [x0, , x1] } = CATA.spikes, dir = x > (x0 + x1) / 2 ? -1 : 1, clear = () => { for (let i = 0; i <= x1 - x0; i++) for (const e of [0, 0.9]) if (spikeUp(x + dir * i, cata.run.t + (i + e) * WAYS.stride)) return false; return true; };
    if (Math.random() < MODEL.dodge) for (let i = 0; i < 40 && !clear(); i++) tick(DT);
    let last = -9;
    for (let i = 0; i <= x1 - x0; i++) if (spikeUp(x + dir * i, cata.run.t + i * WAYS.stride) && (i - last) * WAYS.stride >= 1) { last = i; hazard(CATA.spikes.dmg); }
  }
  // Walks to a tile where want(x, y) holds, the nearest. lost: an unknown way, with wrong turns first. Returns false if
  // the game carried you off (a fall, the Turnabout, a door).
  function go(want, { lost = false, replan = true } = {}) {
    const near = (w) => [...w.values()].filter((n) => want(...n.at)).sort((a, b) => a.d - b.d)[0];
    if (lost) {
      let more = (near(ways())?.d || 0) * WAYS.explore;
      while (more > 4) { const w = [...ways().values()].filter((n) => n.d >= 4 && n.d <= Math.min(14, more) && ![TUSSOCK, CRUMBLE, SPIKES].includes(grid()[n.at[1]][n.at[0]])); if (!w.length) break; const n = w[Math.floor(Math.random() * w.length)]; more -= n.d; if (!go((x, y) => x === n.at[0] && y === n.at[1])) break; }
    }
    for (let tries = 0, waits = 0; tries < 400; tries++) {
      const w = ways(), goal = near(w);
      if (!goal) { if (++waits > 60) { run.stuckAt = { map: S.map, at: pos(), leg: leg?.id }; over('stuck'); } tick(0.5); meet(); continue; }   // the way is under water a moment
      if (!goal.d) return true;
      const path = []; for (let n = goal; n.from; n = w.get(n.from.join())) path.unshift(n.at);
      let ok = true; for (const p of path) if (!open(...p) || !(ok = step(p))) { ok = false; break; }
      if (ok) return true;
      if (!replan) return false;
    }
    run.stuckAt = { map: S.map, at: pos(), leg: leg?.id, why: 'never got there' }; return over('stuck');
  }
  const to = (x, y, o) => go((a, b) => a === x && b === y, o);
  const beside = (x, y, o) => go((a, b) => Math.abs(a - x) + Math.abs(b - y) === 1, o);
  const inside = (r, o) => go((x, y) => within(r, x, y), o);
  const enter = (map, x, y) => { placePlayer(map, x, y, 'up'); emit('map:changed', map); };
  const use = (fn, s = WAYS.use) => { tick(s); fn(); check(); };
  const fightAll = (near = Infinity) => beat(() => slimes.filter((m) => Math.hypot(m.x - S.x, m.y - S.y) < near * T));
  const doLeg = (id, name, fn) => {
    leg = { id, name, done: false, minutes: 0, damage: 0, fought: 0, hazards: 0 }; run.legs.push(leg);
    const t0 = S.time + G.clockAcc * 2, h0 = S.hp, f0 = run.food;
    try { fn(); leg.done = true; } finally { leg.minutes = S.time + G.clockAcc * 2 - t0; leg.damage = Math.max(0, h0 - Math.max(0, S.hp)); leg.food = f0 - run.food; }
  };
  const kit = { S, POL, run, tick, fight, beat, fightAll, go, to, beside, inside, enter, use, doLeg, pos, meet, roll: (p) => Math.random() < p, step };
  try { place.play(kit); run.end = 'done'; } catch (e) { if (!(e instanceof Over)) throw e; } finally { current = null; }
  run.gold = oreValue(S.bag) - bag0;
  return run;
}

// ---- the places ----
const out = (map, to) => DUSK_EXITS[map].find((e) => e.to === to);
const PLACE = {
  gloamwood: { name: 'Gloamwood, the mossy stone', start: STONE.from, play({ enter, beside, doLeg, use, beat }) {
    enter('gloamwood', 46, 20);
    const [x, y] = STONE.tiles[1];
    doLeg('way', 'the way to the stone', () => beside(x, y, { lost: true }));
    doLeg('guard', 'its five dead', () => { use(cata.tryStone); const g = [...(cata.run.guard || [])]; beat(() => g); });
    doLeg('piece', 'the moss piece', () => { beside(x, y); use(cata.tryStone); });
  } },
  tangle: { name: 'the Tangle, end to end', start: 9 * 60, play({ enter, to, doLeg }) {
    enter('tangle', 38, 8);
    doLeg('way', 'from Gloamwood to the Briarwild', () => { const [x, y] = out('tangle', 'briarwild').at; to(x + 1, y, { lost: true }); });
  } },
  briarwild: { name: 'the Briarwild', start: 9 * 60, play({ S, POL, enter, to, beside, inside, doLeg, use, beat, tick, go, roll, meet, pos }) {
    enter('briarwild', B.land.x, B.land.y);
    const rest = () => { if (S.hp < S.maxHp * MODEL.restBelow && !briar.run.warmed.size) { beside(B.fire.x, B.fire.y); use(briar.useFire); } };
    const cut = (k) => { while (!S.dusk.briar.roots.includes(k)) { beside(...ROOTS[k].at); meet(); use(() => briar.strikeRoot(k), MODEL.hit); } };
    doLeg('combs', 'the root of the Combs', () => {
      inside(B.combs.rect, { lost: true });
      B.combs.nests.forEach(([x, y], i) => { while (briar.run.nests[i] > 0) { beside(x, y); meet(); use(() => emit('swing', { map: 'briarwild', x: x * T + 8, y: y * T + 8, reach: 0 }), MODEL.hit); } });
      cut('combs');
    });
    rest();
    doLeg('fen', 'the root of the Fen', () => {
      inside(B.fen.bank, { lost: true });
      for (const [x0, y0, x1, y1] of B.fen.false) if (roll(WAYS.falseWay)) { to(x0, y0, { replan: false }); to(x1, y1, { replan: false }); }
      cut('fen'); inside(B.fen.bank);
    });
    rest();
    doLeg('turn', 'the root of the Turnabout', () => {
      const U = B.turn; beside(...B.rhyme.at, { lost: true }); tick(WAYS.look);
      let slip = roll(1 - (1 - WAYS.misread) ** U.order.length);
      while (!briar.run.guard) {
        inside(U.rect);
        const side = slip && briar.run.ways.you.step === 1 ? U.order[(briar.run.ways.you.step + 1) % 4] : U.order[briar.run.ways.you.step]; if (side !== U.order[briar.run.ways.you.step]) slip = false;
        go((x, y) => within(U.gaps[side], x, y), { replan: false }); tick(0.2);
      }
      const g = briar.run.guard; beat(() => g); cut('turn');
    });
    rest();
    doLeg('boss', 'the Thornback', () => { to(B.heart.in, B.heart.gate[0][0][1]); tick(0.3); const m = briar.run.boss; if (m) beat(() => [m]); tick(0.3); });
    doLeg('chest', 'the chest at the heart', () => { beside(B.heart.chest.x, B.heart.chest.y); use(briar.openHeart); });
    if (POL.ore) doLeg('caches', 'the three caches', () => { rest(); B.caches.forEach(([x, y], i) => { beside(x, y, { lost: true }); use(() => briar.openCache(i)); }); });
  } },
  mournfield: { name: 'Mournfield after dark', start: 20 * 60, play({ enter, to, beside, doLeg, tick }) {
    const [ex, ey] = out('mournfield', 'tangle').at; enter('mournfield', ex, ey - 1); tick(0.3);
    doLeg('chapel', "the chapel, from the Tangle's road", () => to(35, 26, { lost: true }));
    doLeg('vaults', 'the north tomb, at the end of Vault Street', () => to(BARROW.stand.x, BARROW.stand.y, { lost: true }));
    doLeg('graves', 'the four candle-lit graves', () => { for (const m of YARD.mourners) { beside(...m.grave, { lost: true }); tick(WAYS.look); } });
  } },
  court: { name: "the Founders' Court", start: 20 * 60, play({ enter, beside, doLeg, use, tick, beat }) {
    doLeg('court', "the four mourners, their guard and the founders' tomb", () => {
      enter('mournfield', YARD.stairs.barrow.x, YARD.stairs.barrow.y + 1);
      YARD.mourners.forEach((m, i) => { while (yard.run.sides[i] !== m.side && !yard.run.guard) { beside(m.x, m.y); use(() => yard.turnMourner(i)); } });
      const g = yard.run.guard || []; beat(() => g); tick(0.3); beside(YARD.tomb.x, YARD.tomb.y); use(yard.openTomb);
    });
    doLeg('gate', 'out by its gate', () => { const [x, y] = YARD.gate[0]; beside(x, y); use(yard.tryGate); });
  } },
  barrow: { name: 'the north tomb', start: 9 * 60, play({ run, enter, beside, inside, doLeg, use, fightAll, tick }) {
    enter('barrow', BARROW.land.x, BARROW.land.y);
    const [hall, , west, north, east] = BARROW.rooms;
    doLeg('rooms', 'its hall, walk and three vaults', () => { for (const r of [hall, west, north, east]) { inside(r.rect, { lost: true }); tick(0.3); fightAll(8); } });
    doLeg('lamps', 'the three lamps alight at once', () => { run.tries = 0; while (!cata.bierOpen()) { if (++run.tries > 20) break; for (const i of [2, 1, 0]) { beside(...BARROW.lamps[i]); use(() => cata.lightLamp(i)); } } });
    doLeg('bier', 'the bier', () => { inside(BARROW.rooms[5].rect); tick(0.3); fightAll(8); beside(BARROW.bier.x, BARROW.bier.y); use(cata.takeBier); });
    doLeg('chest', 'the chest', () => { beside(BARROW.chest.x, BARROW.chest.y); use(cata.openBarrowChest); });
    doLeg('stair', "the stair to the founders' court", () => beside(BARROW.up.x, BARROW.up.y));
  } },
  crypt: { name: 'the chapel catacombs', start: 9 * 60, play({ S, POL, enter, to, beside, inside, doLeg, use, beat, tick, fightAll, roll }) {
    Object.assign(S.dusk, { key: true, door: true }); enter('crypt', CATA.land.x, CATA.land.y);
    const zone = (id) => CATA.zones.find((z) => z.id === id).rect, c = () => S.dusk.cata;
    const warm = () => { if (S.hp < S.maxHp * MODEL.restBelow && !cata.run.warmed.size) { beside(CATA.brazier.x, CATA.brazier.y); use(cata.useBrazier); } };
    if (POL.ore) doLeg('undercroft', 'the drowned undercroft and its chest', () => { beside(CATA.loose.x, CATA.loose.y); use(cata.pushLoose); beside(CATA.hoard.x, CATA.hoard.y, { lost: true }); use(cata.openHoard); });
    doLeg('nave', 'the stair hall and the nave', () => { inside(zone('nave')); tick(0.3); to(CATA.camp.x, CATA.camp.y); });
    warm();
    doLeg('ossuary', 'the ossuary\'s four sconces', () => { for (const [x, y] of [...SCONCES].reverse()) { beside(x, y, { lost: true }); use(() => cata.lightSconce(x, y)); } });
    warm();
    doLeg('levers', 'the spikes and the four levers', () => {
      for (const k of CATA.keepers) { beside(...k.tomb); tick(WAYS.look); }
      let slip = roll(1 - (1 - WAYS.misread) ** 4);
      while (!c().levers) for (const mark of slip ? [CATA.order[0], CATA.order[2]] : CATA.order) { const l = CATA.levers.find((v) => v.mark === mark); beside(l.x, l.y); use(() => cata.pullLever(mark)); if (slip && mark === CATA.order[2]) { slip = false; fightAll(6); } }
    });
    warm();
    doLeg('gallery', 'the fallen gallery', () => {
      for (const [x, y] of [[72, 35], [65, 25], [74, 29]]) if (roll(WAYS.falseWay)) to(x, y, { replan: false });
      inside(CATA.gallery.end); tick(0.3);
    });
    warm();
    doLeg('choir', "the choir's three waves", () => { to(41, 28); tick(0.3); while (!c().waves) { beat(() => cata.run.foes); tick(0.5); } });
    doLeg('warden', 'the Gravewarden', () => { to(41, 12); tick(0.3); const m = cata.run.boss; if (m) beat(() => [m]); tick(0.3); });
    doLeg('blade', 'the sarcophagus', () => { beside(CATA.sarcophagus.x, CATA.sarcophagus.y); use(cata.openSarcophagus); });
  } },
  // 276: the Dunes on one coach ride (10:00), its three discs, then the vault under them on another
  dunes: { name: 'the Dunes, all three discs', start: 10 * 60, play({ S, enter, to, beside, inside, doLeg, use, beat, tick, roll }) {
    enter('desert', 2, 8);
    const P = DUNES.places, C = DUNES.court;
    doLeg('court', 'the Mirror Court', () => {
      inside(P.court.rect, { lost: true }); tick(WAYS.look);
      const aim = [0, 0, 1, 0, 0]; C.mirrors.forEach(([x, y], i) => { for (let n = roll(WAYS.misread) ? 3 : 1; n && !S.dunes.discs.includes('court') && S.dunes.court[i] !== aim[i]; n--) { beside(x, y); use(() => dunes.turnMirror('desert', i)); } });
    });
    doLeg('sisters', 'the Three Sisters', () => { for (const s of DUNES.sisters.stones) { beside(...s.at, { lost: s === DUNES.sisters.stones[0] }); tick(WAYS.look); } const [x, y] = DUNES.sisters.dig; if (roll(WAYS.falseWay)) { beside(55, 38); use(() => dunes.dig(55, 39)); } beside(x, y); use(() => dunes.dig(x, y)); });
    doLeg('well', 'the Far Well', () => { beside(...DUNES.rest, { lost: true }); use(dunes.rest); });
    doLeg('ribs', "the Ribs' three waves", () => { beside(...DUNES.ribs.skull[0], { lost: true }); use(dunes.useSkull); while (!S.dunes.discs.includes('ribs')) { beat(() => dunes.fightIn()?.foes || []); tick(0.5); } });
    doLeg('gate', 'the Buried Gate', () => { to(DUNES.gate.stand.x, DUNES.gate.stand.y, { lost: true }); use(dunes.useGate); });
  } },
  sunvault: { name: 'the Sun Vault', start: 10 * 60, play({ S, enter, to, beside, doLeg, use, beat, tick, fightAll }) {
    Object.assign(S.dunes, { discs: Object.keys(DUNES.discs), gate: true }); enter('sunvault', VAULT.land.x, VAULT.land.y);
    const aim = (id, name, turns) => doLeg(id, name, () => { VAULT.mirrors.forEach(([x, y], i) => { if (S.dunes.mirrors[i] !== turns[i] && !S.dunes.eyes.includes(id)) { beside(x, y); use(() => dunes.turnMirror('sunvault', i)); tick(WAYS.look); } }); if (!S.dunes.eyes.includes(id)) throw new Error(`the ${id} eye is shut`); });
    const chest = (k) => { beside(...VAULT.chests[k]); use(() => dunes.openVaultChest(k)); };
    for (const k of ['west', 'east', 'north']) { aim(k, `the ${k} eye`, SUN_WAYS[k]); if (k !== 'north') doLeg(`${k}Room`, `the ${k} room and its chest`, () => { chest(k); fightAll(8); }); }
    doLeg('hall', "the last hall's three waves", () => { to(17, 7); tick(0.3); while (!S.dunes.beaten) { beat(() => dunes.fightIn()?.foes || []); tick(0.5); } });
    doLeg('hoard', 'the hoard', () => chest('hoard'));
  } },
  // 279: the Sunless Stair from the top on one ride, every hall lit, then the King. The burning sun is the game's own;
  // the King is held to the beam as a player who has learnt him would: lured across it, lookFor s at a time.
  sunstair: { name: 'the Sunless Stair, halls 1 to 12', start: 10 * 60, play({ S, beside, doLeg, use, beat, tick, fightAll, meet }) {
    Object.assign(S.dunes, { discs: Object.keys(DUNES.discs), gate: true, eyes: ['west', 'east', 'north'], beaten: true, chests: ['west', 'east', 'hoard'] });
    for (let n = 1; n < STAIR.halls; n++) doLeg(`hall${n}`, `hall ${n}`, () => {
      stair.enterHall(n); fightAll(9);
      stair.here.hall.answer.forEach((t, i) => { if (!stair.here.solved && stair.here.turns[i] !== t) { beside(...stair.here.hall.mirrors[i]); tick(WAYS.look); use(() => stair.turnHere(i)); } });
      if (Object.hasOwn(STAIR.chests, n)) { beside(...STAIR.chest); use(stair.openLanding); }
      beside(...STAIR.down);
    });
    doLeg('king', 'the Sunless King', () => {
      stair.enterHall(STAIR.halls); const m = stair.here.king;
      while (!stair.here.solved) {
        tick(WAYS.lure); meet(); if (m.shade) { const [x, y] = stair.here.hall.sun; Object.assign(m, { x: (x + 1) * T + 8, y: y * T + 12 }); Object.assign(S, { x: m.x + 14, y: m.y }); tick(0.1); }
        beat(() => (m.shade ? slimes.filter((o) => o.called) : [m])); tick(0.1);
      }
    });
  } },
};
const SUN_WAYS = { west: [1, 0, 1, 0, 0], east: [0, 0, 1, 1, 0], north: [0, 0, 0, 0, 0] };   // how the vault's mirrors stand for each eye
export const PLACES = Object.fromEntries(Object.entries(PLACE).map(([id, p]) => [id, { id, ...p }]));

export function venture({ place = 'briarwild', policy = 'fast', gear = 'early', day = 3, start = null } = {}) { return trip(PLACES[place], { policy, gear, day, start }); }

// ---- Many visits, and the report ----
const mean = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
export function summariseTrips(runs) {
  const ends = {}, legs = new Map();
  for (const r of runs) {
    const last = r.legs.at(-1), k = r.end === 'done' ? 'done' : `${r.end} at ${last?.name || 'the start'}`; ends[k] = (ends[k] || 0) + 1;
    for (const l of r.legs) (legs.get(l.id) || legs.set(l.id, []).get(l.id)).push(l);
  }
  return { runs: runs.length, done: runs.filter((r) => r.end === 'done').length, ends, maxHp: runs[0]?.maxHp, gold: Math.round(mean(runs.map((r) => r.gold))), tries: runs[0]?.tries ? mean(runs.filter((r) => r.tries).map((r) => r.tries)) : null,
    legs: [...legs].map(([id, l]) => ({ id, name: l[0].name, reached: l.length, done: l.filter((x) => x.done).length, minutes: mean(l.map((x) => x.minutes)), damage: mean(l.map((x) => x.damage)), worst: pct(l.map((x) => x.damage), 0.9), food: mean(l.map((x) => x.food)), fought: mean(l.map((x) => x.fought)), hazards: mean(l.map((x) => x.hazards)) })) };
}
export function reportTrips(results, { place, gear }) {
  const p = PLACES[place], L = [`# Venture report: ${p.name}`, '',
    `Gear **${gear}** (${JSON.stringify(GEAR[gear])}). One visit from ${Math.floor(p.start / 60)}:00 unless --start says otherwise; it ends when every leg is done, or health (food eaten below ${MODEL.eatBelow * 100}%) or the night runs out: nobody turns back. The place and its creatures are the game's; the player is modelled: ${JSON.stringify(MODEL)}, ${JSON.stringify(WAYS)}.`, ''];
  for (const [policy, s] of Object.entries(results)) {
    L.push(`## The ${policy} player (${s.runs} visits)`, '',
      `Finished: **${s.done} of ${s.runs}**. Ended: ${Object.entries(s.ends).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}. Loot a visit: ${s.gold}g.${s.tries ? ` Rounds of the lamps: ${s.tries.toFixed(1)}.` : ''}`, '',
      '| Leg | Reached | Done | Minutes | Health lost (worst tenth), of ' + s.maxHp + ' | Food | Fought | Falls and spikes |', '|---|---|---|---|---|---|---|---|');
    for (const l of s.legs) L.push(`| ${l.name} | ${l.reached} | ${l.done} | ${l.minutes.toFixed(0)} | ${l.damage.toFixed(0)} (${l.worst.toFixed(0)}) | ${l.food.toFixed(1)} | ${l.fought.toFixed(1)} | ${l.hazards.toFixed(1)} |`);
    L.push('');
  }
  return L.join('\n');
}

// The command line's part (tools/delve.mjs hands over for a zone that is a place): one report a place.
export function reports({ zone, runs = 20, policies = ['fast', 'greedy'], gear = 'early', start = null }) {
  const ids = zone === 'duskmarch' ? Object.keys(PLACES).filter((k) => !['dunes', 'sunvault', 'sunstair'].includes(k)) : [zone];
  if (!PLACES[ids[0]]) throw new Error(`No such zone: ${zone}. Places: duskmarch, ${Object.keys(PLACES).join(', ')}.`);
  const json = {}, md = ids.map((place) => { json[place] = Object.fromEntries(policies.map((policy) => [policy, summariseTrips(Array.from({ length: runs }, (_, i) => venture({ place, policy, gear, start, day: 1 + (i % 28) })))])); return reportTrips(json[place], { place, gear }); }).join('\n');
  return { md, json };
}
