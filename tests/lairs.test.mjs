// Roadmap 263: every guardian fights in a way of its own, and its room holds something that throws it open
// (data/lairs.js, systems/lairs.js, systems/lairs/). These keep that true for a boss added later.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { G } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { runUpdaters, runInteractions, promptFor, collectEntities } from '../src/core/registry.js';
import { MONSTERS } from '../src/data/monsters.js';
import { LAIRS, LAIR_KINDS, GUARD, OPEN, CRASH, BACK, CALM, pace, USE_EVERY } from '../src/data/lairs.js';
import { howToFight } from '../src/data/bestiary.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { ZONES } from '../src/data/zones.js';
import { TILE } from '../src/data/tiles.js';
import { slimes, spawnBoss, hitMonster, untouchable, shots } from '../src/systems/monsters.js';
import { fights, fightOn } from '../src/systems/lairs.js';
import { bossFight } from '../src/systems/bossFights.js';
import { lairOf, marks, isOpen, throwOpen, inside, mid } from '../src/systems/lairKit.js';
import { has } from '../src/systems/status/index.js';
import { enterMine } from '../src/systems/mine.js';
import { placePlayer, blocked, CREATURE_BOX } from '../src/systems/world.js';
import { emit } from '../src/core/events.js';
import { blowFrom } from '../src/render/guardianArt.js';
import { LOOKS, pieceFrame, chainLinks, spans } from '../src/render/lairArt.js';
import { LAIR_SHEET, LAIR_FX } from '../src/data/sprites.js';
import { moods, falls, air, updateAir } from '../src/systems/lairMood.js';
import { ROOM, FALL, ENTER, atStage } from '../src/data/lairs.js';
import { TRACKS } from '../src/data/musicTracks.js';
import { SFX_FILES } from '../src/data/audio.js';
import { musicContext, pickTrack } from '../src/systems/musicDirector.js';
import { on } from '../src/core/events.js';
import '../src/systems/briarwild.js';
import '../src/systems/catacombs.js';
import { stepAside } from '../src/ui/fieldnotes.js';
import { freshFarm } from './setup.mjs';

const BOSSES = Object.keys(MONSTERS).filter((k) => MONSTERS[k].boss);
const WHERE = {};   // where each is met: a mine floor, or a map always there
for (const [zone, Z] of Object.entries(ZONES)) for (const b of Z.bands?.list || []) if (b.guardian) WHERE[b.guardian.kind] = { zone, floor: b.to, at: b.guardian.at };
const HOME = { thornback: { map: 'briarwild', at: { x: 34, y: 28 } }, gravewarden: { map: 'crypt', at: { x: 41, y: 8 } } };

const run = (s, dt = 1 / 60) => { for (let t = 0; t < s; t += dt) { G.hurtT = 0; runUpdaters(dt); } };
const at = (x, y) => Object.assign(G.S, { x: x * T + 8, y: y * T + 10 });
// The boss on its feet in its own lair, the farmer out of its way; pin: held at a tile, so a fight can be posed.
function lair(kind) {
  slimes.length = 0; freshFarm(); fights.length = marks.length = shots.length = 0;
  G.paused = false; G.cut = null; G.P2 = null; G.graceT = 0; G.block = 0; G.dialog = { you: false, p2: false };
  G.S.cutscenes = new Proxy({}, { get: () => 1, has: () => true });
  if (HOME[kind]) { const { map, at: a } = HOME[kind]; placePlayer(map, a.x + 4, a.y, 'left'); if (map === 'crypt') { emit('game:reset'); runUpdaters(0.01); } else spawnBoss(map, kind, a.x, a.y); }   // the apse wakes its own as you walk in
  else enterMine(WHERE[kind].floor, WHERE[kind].zone);
  G.cut = null; G.S.hp = G.S.maxHp = 1e6; G.hurtT = 0;
  const F = fights[0];
  assert.equal(F?.kind, kind, `${kind}'s fight starts where it is met`);
  F.next = 1e9; F.m.speed = 0; F.m.rest = 1e9; run(0.02); F.m.still = 0;   // 264: past its entrance
  return F;
}
const pin = (F, x, y) => Object.assign(F.m, { x, y, tx: x, ty: y });
const use = (F, p) => runInteractions({ mapId: F.map, tx: p.x, ty: p.y, tile: MAPS[F.map].grid[p.y][p.x], item: 'sword' });

test('every boss has its numbers, its module, its words and its art, and none is left over', () => {
  assert.deepEqual([...LAIR_KINDS].sort(), [...BOSSES].sort());
  for (const k of BOSSES) {
    const L = LAIRS[k];
    assert.equal(typeof lairOf(k)?.attack, 'function', `${k}: an attack`);
    assert.ok(L.goal.length <= 75 && L.tip, `${k}: words`);
    assert.equal(howToFight(k), L.tip, 'its Bestiary card says how');
    assert.ok(LAIR_SHEET.rows.includes(k), `${k}: its piece is drawn`);
    assert.ok(L.piece.verb || L.piece.look || L.piece.flat, `${k}: you can tell what its piece is for`);
    assert.ok(L.move.every > 3 && L.move.warn >= 0.5, `${k}: its blow is shown in time to step away`);
  }
  assert.equal(new Set(BOSSES.map((k) => LAIRS[k].piece.name)).size, BOSSES.length, 'no two rooms hold the same help');
  const files = readdirSync(new URL('../src/systems/lairs/', import.meta.url)).filter((f) => f !== 'index.js').map((f) => f.replace('.js', ''));
  assert.deepEqual(files.sort(), [...BOSSES].sort());
});

test('its pieces stand in its lair where you can reach them, and the way out stays clear', () => {
  for (const k of BOSSES) {
    const F = lair(k), g = MAPS[F.map].grid, P = F.D.piece;
    assert.equal(F.pieces.length, P.at.length);
    const from = [Math.floor(G.S.x / T), Math.floor((G.S.y - 2) / T)], seen = new Set([from.join()]), q = [from];
    for (const [x, y] of q) for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (g[b]?.[a] !== undefined && !SOLID.has(g[b][a]) && !seen.has(`${a},${b}`)) { seen.add(`${a},${b}`); q.push([a, b]); }
    for (const p of F.pieces) {
      assert.equal(g[p.y][p.x], P.flat ? TILE.lairPlate : TILE.lairPiece);
      assert.ok(P.flat ? seen.has(`${p.x},${p.y}`) : [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => seen.has(`${p.x + a},${p.y + b}`)), `${k}: ${P.name} at ${p.x},${p.y} is reached`);
    }
    const W = WHERE[k]; if (W) { const { ladder } = ZONES[W.zone].bands.of(W.floor).guardian; assert.ok(seen.has(`${ladder.x},${ladder.y}`), `${k}: the ladder down opens on open floor`); }
  }
});

test('on its guard it takes less, thrown open it takes more and stands still, and one opening never runs into the next', () => {
  for (const k of BOSSES) {
    const F = lair(k); run(0.05);
    const blow = () => { const hp = F.m.hp; hitMonster(F.m, 10); return hp - F.m.hp; };
    const guarded = blow();
    const full = F.m.hp; assert.ok(throwOpen(F, 3)); assert.ok(Math.abs(full - F.m.hp - F.m.maxHp * CRASH) < 1e-6, `${k} is hurt by what is thrown at it`); assert.ok(isOpen(F)); assert.ok(!throwOpen(F, 3));
    const open = blow();
    assert.ok(Math.abs(open / guarded - (1 + OPEN) / (1 - GUARD)) < 1e-6, `${k}: ${guarded} then ${open}`);
    const x = F.m.x; F.m.speed = 60; F.m.kx = 0; run(1); assert.equal(F.m.x, x, `${k} stands still`);
    F.m.speed = 0; run(2.2); assert.ok(!isOpen(F) && has(F.m, 'lairguard'), `${k} is back on its guard`);
    F.m.hp = 5; throwOpen(F, 1); assert.ok(slimes.includes(F.m) && F.m.hp >= 1, 'the last blow is yours');
  }
});

test('its attack is shown first, lands on a farmer who stays, and misses one who is gone', () => {
  for (const k of BOSSES) {
    for (const stay of [true, false]) {
      const F = lair(k), f = G.S;
      if (k === 'thornback') { at(35, 28); pin(F, G.S.x - 32, G.S.y); }   /* 296: clear of its body */ else if (k === 'gravewarden') { at(43, 12); } else at(12, 11);
      if (k === 'drownedregent') F.next = 1e9;
      const spot = { x: f.x, y: f.y }, hp = f.hp;
      const chance = Math.random; if (k === 'thornback') Math.random = () => 0;   // a thorn of its ring comes straight at the farmer
      F.next = 0; run(0.1); Math.random = chance;
      assert.ok(marks.some((m) => !m.down) || untouchable(F.m), `${k}: something shows before it lands`);
      assert.equal(f.hp, hp, `${k}: nothing hurts yet`);
      const gap = k === 'drownedregent' && (() => { const [a, b] = marks.map((m) => m.shape.rect).sort((p, q) => p[1] - q[1]); return (a[3] + b[1]) / 2; })();
      for (let t = 0; t < 6; t += 0.25) {
        if (stay) Object.assign(f, k === 'drownedregent' ? { x: spot.x, y: 60 } : spot);
        else Object.assign(f, k === 'drownedregent' ? { x: 6 * T, y: gap }   /* in the gap, and not up against the Regent */ : k === 'thornback' ? { x: 41 * T, y: 32 * T } : { x: (k === 'gravewarden' ? 35 : 3) * T + 8, y: (k === 'gravewarden' ? 8 : 4) * T + 4 });
        if (!stay) { F.m.bs === 'under' && (F.own.dig = 0.01); shots.length = 0; if (t < 0.3 && ['prismgolem'].includes(k)) { Object.assign(f, spot); } }
        if (stay ? k !== 'thornback' : true) pin(F, F.m.x, F.m.y);
        run(0.25);
        if (stay && f.hp < hp) break;
      }
      if (stay) assert.ok(f.hp < hp, `${k}: it lands`);
      else if (!['gravewarden', 'rootgnawer', 'boneabbot'].includes(k)) assert.equal(f.hp, hp, `${k}: it can be got away from`);
    }
  }
});

// How each room is worked, played through: [set the scene, then what happens].
const WORK = {
  rootgnawer(F, p) { const c = mid(p); pin(F, c.x + 18, c.y); use(F, p); run(1); },
  mossmother(F, p) { pin(F, 10 * T, p.y * T + 8); use(F, p); run(0.7); },
  rimehorn(F, p) { const c = mid(p); pin(F, c.x + 30, c.y + 2); Object.assign(G.S, { x: c.x - 40, y: c.y + 2 }); Object.assign(F.m, { cs: 'charge', ct: 1, cn: 1, cdx: -1, cdy: 0 }); run(0.5); },
  boneabbot(F, p) { const c = mid(p); use(F, p); run(0.3); assert.ok(!isOpen(F), 'not until it is in the light'); pin(F, c.x + 20, c.y); run(0.1); },
  emberwyrm(F, p) { const c = mid(p); pin(F, c.x + 30, c.y); use(F, p); run(0.05); },
  prismgolem(F, p) { const c = mid(p); pin(F, 12 * T, c.y); Object.assign(G.S, { x: c.x + (c.x < 12 * T ? -14 : 14), y: c.y }); F.next = 0; run(2); },
  tombking(F, p) { const c = mid(p); at(p.x, p.y); run(0.05); at(12, 13); pin(F, c.x + 5, c.y); run(1); },
  drownedregent(F, p) { F.next = 0; run(0.1); pin(F, 6 * T, 7 * T); assert.ok(!use(F, p) || p.rest === 0, 'full of water while the tide gathers'); assert.ok(!isOpen(F)); run(F.D.move.warn + 0.3); assert.ok(use(F, p)); run(0.05); assert.ok(!marks.some((k) => k.look === 'tide'), 'the tide is broken'); },
  thornback(F, p) { const c = mid(p); pin(F, c.x + 20, c.y); use(F, p); run(1); },
  gravewarden(F, p) { use(F, p); run(1); assert.ok(!isOpen(F), 'one chain is not enough'); use(F, F.pieces.find((q) => q !== p)); run(0.05); },
};
test('each room throws its own guardian open, then rests and comes back', () => {
  for (const k of BOSSES) {
    for (let i = 0; i < LAIRS[k].piece.at.length; i++) {
      const F = lair(k), p = F.pieces[i], P = F.D.piece;
      at(12, 13); if (F.map !== 'mine') at(k === 'thornback' ? 36 : 42, k === 'thornback' ? 27 : 13);
      run(0.05);
      WORK[k](F, p);
      assert.ok(isOpen(F), `${k}: ${P.name} ${i} throws it open`);
      assert.ok(p.rest > 0, 'and is spent');
      if (P.verb) { assert.equal(promptFor({ mapId: F.map, tx: p.x, ty: p.y, tile: TILE.lairPiece, item: 'sword' })?.includes(P.name) || false, false, 'no prompt while it rests'); }
      F.next = 1e9; at(12, 13); if (F.map !== 'mine') at(k === 'thornback' ? 30 : 42, k === 'thornback' ? 25 : 14);
      run(P.rest + 0.2, 0.05);
      if (P.loose) assert.ok(!F.pieces.includes(p) && MAPS[F.map].grid[p.y][p.x] === p.under, 'it is gone, and the floor under it is back');
      else assert.equal(p.rest, 0, 'it comes back');
    }
  }
});

// 355: a tester found the rooms alike: four things to use at the corners of a box. Where a room's pieces stand, by which
// third of the room they take up they are in, across and down, is its own. ALIKE: those still to be changed (docs/ROADMAP.md
// 359); take a room off as it is, and never add one.
const ALIKE = ['rimehorn', 'prismgolem'];
const layoutOf = (at) => {
  const third = (i) => { const v = at.map((p) => p[i]), lo = Math.min(...v), wide = Math.max(...v) - lo + 1; return (n) => Math.floor(((n - lo) / wide) * 3); }, a = third(0), b = third(1);
  return at.map(([x, y]) => `${a(x)}${b(y)}`).sort().join(' ');
};
test('no two rooms are laid out alike', () => {
  const box = layoutOf([[0, 0], [9, 0], [0, 9], [9, 9]]), seen = new Map();
  for (const k of BOSSES) {
    const l = layoutOf(LAIRS[k].piece.at);
    if (ALIKE.includes(k)) { assert.equal(l, box, `${k} has a layout of its own now: take it off ALIKE`); continue; }
    assert.notEqual(l, box, `${k}: four pieces at the corners of a box, again`);
    assert.ok(!seen.has(l), `${k} and ${seen.get(l)}`); seen.set(l, k);
  }
});

test('the Rootgnawer shakes a root down close by each time it comes up to stay, and never where it would shut anyone in', () => {
  const F = lair('rootgnawer'), g = MAPS.mine.grid, L = F.D.piece.loose, start = F.pieces.map((p) => `${p.x},${p.y}`), places = new Set();
  assert.deepEqual(L.keep, [Object.values(ZONES[WHERE.rootgnawer.zone].bands.of(WHERE.rootgnawer.floor).guardian.ladder)], 'the way down is kept free');
  for (let i = 0; i < 40; i++) {
    const spot = [[6, 8], [20, 8], [14, 12], [8, 13], [21, 13]][i % 5]; at(...spot); pin(F, G.S.x, G.S.y); F.stage = 1 + (i % 3); F.D = atStage('rootgnawer', F.stage);
    const before = new Set(F.pieces); F.next = 0; run(0.05); F.next = 1e9;
    for (let t = 0; t < 14 && (untouchable(F.m) || F.own.more > 0 || marks.length || F.timers.length); t += 0.1) run(0.1);
    const fresh = F.pieces.filter((p) => !before.has(p));
    assert.ok(fresh.length <= 1, 'one an attack, however often it bursts up'); assert.ok(F.pieces.length <= L.most);
    for (const p of fresh) {
      places.add(`${p.x},${p.y}`);
      assert.equal(g[p.y][p.x], TILE.lairPiece); assert.ok(p.rest === 0 && !start.includes(`${p.x},${p.y}`));
      assert.ok(Math.hypot(p.x - spot[0], p.y - spot[1]) > 1.5, 'not on the farmer');
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) assert.ok((!x && !y) || !SOLID.has(g[p.y + y][p.x + x]), 'a way round it');
      for (const q of F.pieces) assert.ok(q === p || Math.hypot(p.x - q.x, p.y - q.y) >= L.apart, 'clear of the others: room for its rush');
    }
    F.m.bs = undefined;
    for (const p of fresh) { use(F, p); run(F.D.piece.open + F.D.piece.rest + 1.5); }   // cut, and gone
  }
  assert.ok(places.size >= 12, `roots came down in ${places.size} places`);
  const standing = [...F.pieces]; use(F, F.pieces[0]); const cut = standing.find((p) => p.rest > 0); hitMonster(Object.assign(F.m, { bs: undefined }), 1e9); run(0.05);
  assert.ok(cut && !SOLID.has(g[cut.y][cut.x]), 'a cut one does not outlive the fight');
  assert.equal(g.flat().filter((t) => t === TILE.lairPiece).length, standing.length - 1, 'and none is left in the floor unaccounted for');
});

test('the light keeps the Abbot\'s dead down; elsewhere they get up once', () => {
  const fall = (lit) => {
    const F = lair('boneabbot'), p = F.pieces[0], c = mid(p);
    at(12, 13); pin(F, 20 * T, 8 * T); run(0.05);
    if (lit) use(F, p);
    emit('monster:slain', { kind: 'skeleton', x: c.x + 10, y: c.y + 10, map: 'mine' });
    run(F.D.move.again + 0.3);
    return { F, up: slimes.filter((m) => m !== F.m) };
  };
  assert.equal(fall(true).up.length, 0);
  const { F, up } = fall(false);
  assert.equal(up.length, 1);
  hitMonster(up[0], 1e9); run(F.D.move.again + 0.3);
  assert.equal(slimes.filter((m) => m !== F.m).length, 0, 'not twice');
});

// 358: the two winches.
test('one winch drags the Gravewarden part of the way and its chain slips in time; both bind it on the seal, wherever it stood', () => {
  const chains = () => marks.filter((k) => k.look === 'chain').length;
  const spots = []; lair('gravewarden');
  for (let y = 4; y <= 14; y++) for (let x = 34; x <= 49; x++) if (!blocked(x * T + 8, y * T + 8, CREATURE_BOX, 'crypt')) spots.push([x, y]);
  assert.ok(spots.length > 80);
  const stuck = [], F = lair('gravewarden'), [a, b] = F.pieces, P = F.D.piece, S = P.seal, off = () => Math.hypot(F.m.x - S.x, F.m.y - S.y);
  assert.ok(Math.hypot(b.x - a.x, b.y - a.y) * T / 62 < P.grip * 0.5, 'time to cross to the other, twice over');
  at(42, 13);
  for (const [x, y] of spots) {
    pin(F, x * T + 8, y * T + 8); const far = off();
    use(F, a); run(1.2, 1 / 30); if (far > S.r && Math.hypot(F.m.x - x * T - 8, F.m.y - y * T - 8) < 12) stuck.push(`${x},${y} at first`); assert.equal(chains(), 1);
    use(F, b); run(2.1, 1 / 30); assert.ok(isOpen(F)); assert.equal(chains(), 2); if (off() > S.r) stuck.push(`${x},${y}`);
    run(P.rest + 0.5, 0.25); F.m.hp = F.m.maxHp;
  }
  assert.deepEqual(stuck, [], 'bound on the seal, wherever it stood');
  use(F, a); run(P.grip + 0.1);
  assert.equal(chains(), 0, 'it slips'); assert.ok(!isOpen(F) && a.rest <= P.slip); run(P.slip + 0.1); assert.equal(a.rest, 0, 'and can soon be hauled again');
});

// 357: the one bell.
test('the Drowned Regent\'s tide rises at the bell, wherever you stand, so the way to it is through the gap', () => {
  for (const x of [4, 12, 21]) {
    const F = lair('drownedregent'), bell = mid(F.pieces[0]); assert.equal(F.pieces.length, 1);
    at(x, 7); pin(F, 12 * T, 10 * T); F.next = 0; run(F.D.move.warn + 0.15);
    const walls = marks.filter((k) => k.look === 'tide' && k.down); assert.ok(walls.length);
    assert.ok(walls.every((k) => !k.right && Math.abs(k.shape.rect[2] - bell.x) < 3 * T), `from the bell's end, standing at ${x}`);
    const left = Math.min(...walls.map((k) => k.t)), hall = bell.x - 3 * T;
    assert.ok(left > (hall / 2) / 62, 'time to come through from the middle of the hall and ring it');
  }
});

// 356: the row down the nave.
test('a vigil candle burns until the Abbot comes, breaks its ward once, and each new stage snuffs the row', () => {
  const F = lair('boneabbot'), [p, q] = F.pieces, c = mid(p), P = F.D.piece, lit = (o) => marks.find((k) => k.p === o);
  assert.equal(new Set(F.pieces.map((o) => o.y)).size, 1, 'one row');
  at(12, 13); pin(F, 20 * T, 6 * T); run(0.05); use(F, p); run(P.rest + P.burns, 0.05);
  assert.equal(lit(p)?.look, 'light', 'it waits for the Abbot, however long'); assert.ok(p.rest > 0, 'and is not to be lit twice');
  pin(F, c.x + 20, c.y); run(0.1); assert.ok(isOpen(F)); assert.equal(lit(p).look, 'spentlight');
  run(P.open + (P.reel || 0) + 1); assert.ok(!isOpen(F), 'the same candle does not open it again');
  use(F, q); pin(F, mid(q).x, c.y); run(0.1); assert.ok(isOpen(F), 'the next one does'); run(P.open + 0.5);
  use(F, F.pieces[4]); wound(F, 0.6); run(0.1);
  assert.equal(F.stage, 2); assert.ok(!marks.some((k) => k.p), 'every light is out'); assert.ok(F.pieces.every((o) => o.rest === 0), 'and the whole row can be lit again');
});

test('the Prism Golem\'s sheen fails while it stands open, and a crystal is cover from the beam', () => {
  const F = lair('prismgolem'); run(0.05);
  assert.ok(has(F.m, 'prismsheen'));
  const hp = G.S.hp; WORK.prismgolem(F, F.pieces[0]);
  assert.equal(G.S.hp, hp, 'behind the crystal the beam does not reach you');
  assert.ok(!has(F.m, 'prismsheen')); run(F.D.piece.open + 0.1); assert.ok(has(F.m, 'prismsheen'));
});

test('nothing of a fight outlives it: marks, goal, guard; and a boss set anywhere else still fights', () => {
  for (const k of BOSSES) {
    const F = lair(k); assert.equal(bossFight(F.map).hint, F.D.goal);
    F.next = 0; run(0.1); hitMonster(Object.assign(F.m, { bs: undefined }), 1e9); run(0.05);
    assert.equal(fights.length, 0); assert.equal(marks.length, 0); assert.equal(bossFight(F.map), null);
  }
  lair('rootgnawer'); enterMine(3, 'hollow'); assert.equal(fights.length, 0, 'leaving the floor ends it');
  freshFarm(); G.S.cutscenes.boss_gravewarden = 1; placePlayer('farm', 10, 12, 'right'); slimes.length = 0; spawnBoss('farm', 'gravewarden', 14, 12); run(0.02); slimes[0].still = 0; slimes[0].speed = 0;
  assert.equal(fightOn('farm').pieces.length, 0); fightOn('farm').next = 0; run(0.1); assert.ok(marks.length);
});

test('a room worked at a fair pace fells its guardian in about the time it always took; one never worked is slower, not a wall', () => {
  for (const k of BOSSES) { assert.ok(pace(k) > 0.95 && pace(k) < 1.25, `${k}: ${pace(k)} every ${USE_EVERY} s`); assert.ok(pace(k, Infinity) >= 0.65); }
  for (const src of LAIR_KINDS) assert.ok(LAIRS[src].move.dmg <= 1.5);
  assert.ok(inside({ circle: [0, 0, 5] }, { x: 3, y: 4 }) && !inside({ line: [0, 0, 10, 0, 2] }, { x: 5, y: 3 }) && LOOKS.dust);
});

// A paper that follows the canvas's moves and scales, so a drawing's true place is known.
function placed(draw) {
  const spots = [], stack = []; let M = { k: 1, x: 0, y: 0 };
  const c = new Proxy({ fillStyle: '', globalAlpha: 1, save() { stack.push({ ...M }); }, restore() { M = stack.pop(); }, translate(x, y) { M.x += x * M.k; M.y += y * M.k; }, scale(k) { M.k *= k; },
    fillRect(x, y, w, h) { spots.push([M.x + (x + w / 2) * M.k, M.y + (y + h / 2) * M.k]); } }, { get: (o, p) => (p in o ? o[p] : () => {}), set: (o, p, v) => { o[p] = v; return true; } });
  draw(c); return spots;
}
test('every guardian is drawn where it stands, and lifted when it leaps', () => {
  for (const kind of BOSSES) {
    const F = lair(kind); run(ENTER + 0.1); Object.assign(F.m, { bs: undefined, hidden: false, lift: 0 });
    const body = () => { slimes.length = 0; slimes.push(F.m); const e = collectEntities().filter((o) => o.y === F.m.y); assert.ok(e.length, `${kind} is in the scene`); return placed((c) => e.forEach((o) => o.draw(c))); };
    const a = body(), avg = (l, i) => l.reduce((s, p) => s + p[i], 0) / l.length;
    assert.ok(a.length > 4 && a.every(([x, y]) => Math.abs(x - F.m.x) < 60 && y - F.m.y < 24 && F.m.y - y < 90), `${kind} is drawn at its own spot`);
    const low = avg(a, 1); F.m.lift = 20;
    assert.ok(low - avg(body(), 1) > 10, `${kind} rises when lifted`);
  }
});

// ---- roadmap 264: how each fight grows, and how its room feels ----
const wound = (F, share) => { F.m.bs = undefined; F.m.hp = F.m.maxHp * share; hitMonster(F.m, 1); };

test('every boss has a title, last words, two stages that change its own attack, a mood, a cry and music of its own', () => {
  for (const k of BOSSES) {
    const L = LAIRS[k], B = MONSTERS[k].boss;
    assert.ok(L.title && L.title.length <= 40 && L.last && L.last.length <= 48, `${k}: the words under its name`);
    assert.equal(L.stages.length, B.marks.length, `${k}: a stage for each mark`); assert.equal(B.callLines.length, B.marks.length, `${k}: words for each`);
    for (const [i, s] of L.stages.entries()) {
      const was = atStage(k, i + 1).move, now = atStage(k, i + 2).move;
      assert.ok(Object.entries(s.move).some(([key, v]) => was[key] !== v) && Object.keys(L.move).every((key) => key in now), `${k}: stage ${i + 2} changes its attack`);
      assert.ok(s.hint && s.hint.length <= 60, `${k}: stage ${i + 2} is told`);
      assert.ok(now.dmg <= L.move.dmg, 'it grows by pattern, never by a harder blow');
    }
    assert.ok(/^\d+,\d+,\d+$/.test(L.mood.rgb) && ['dig', 'drop', 'gather'].includes(L.mood.enter) && ['sink', 'burst', 'fade'].includes(L.mood.end) && L.mood.stuff.length && ['rise', 'fall', 'blow', 'drift'].includes(L.mood.air.way), `${k}: a mood`);
    assert.ok(SFX_FILES[`${k}Roar`], `${k}: a cry`);
    assert.equal(TRACKS.filter((t) => t.guardian === k).length, 1, `${k}: music`);
  }
  for (const what of [(L) => L.title, (L) => L.last, (L) => L.mood.rgb]) assert.equal(new Set(BOSSES.map((k) => what(LAIRS[k]))).size, BOSSES.length, 'no two alike');
});

test('it comes in before it fights: it neither moves nor strikes, and its name is told', () => {
  for (const k of BOSSES) {
    const cards = []; on('boss:card', (c) => cards.push(c));
    const F = lair(k); F.m.still = ENTER; F.next = 0; F.m.speed = 60;
    assert.ok(F.m.stand, `${k} is seen coming in`);
    const x = F.m.x, y = F.m.y; run(ENTER * 0.8);
    assert.ok(!marks.length && F.m.x === x && F.m.y === y && !untouchable(F.m), `${k} waits`);
    run(0.6); assert.equal(F.m.stand, null, 'then it is itself');
    assert.equal(cards.at(-1).line, LAIRS[k].title);
  }
});

test('it waits for a farmer to be there before it comes in, so its name and cry are never lost to the way in', () => {
  const where = []; on('boss:enter', ({ F }) => where.push([F.map, G.S.map]));
  lair('rootgnawer'); assert.equal(where.length, 1, 'once'); assert.deepEqual(where[0], ['mine', 'mine']);
});

test('each mark begins a stage once: its attack grows, it gathers itself first, and the room deepens', () => {
  for (const k of BOSSES) {
    const F = lair(k); run(ENTER + 0.1);
    assert.equal(F.stage, 1); assert.equal(bossFight(F.map).hint, LAIRS[k].goal);
    let deep = moods[F.map].k;
    for (const [i, share] of [0.6, 0.3].entries()) {
      wound(F, share); run(0.05);
      assert.equal(F.stage, i + 2, `${k}: stage ${i + 2}`); assert.deepEqual(F.D, atStage(k, i + 2));
      assert.ok(F.m.still > 0 && F.next >= 0.9, `${k} gathers itself before it strikes`);
      F.next = 1e9; run(2.5); assert.ok(moods[F.map].k > deep, `${k}: the room deepens`); deep = moods[F.map].k;
      assert.equal(F.stage, i + 2, 'once each');
    }
    assert.ok(Math.abs(deep - ROOM.depth.at(-1)) < 1e-6);
    F.opens = 1; assert.ok(bossFight(F.map).hint.endsWith(F.D.hint), 'once you know its room, the line tells what is new');
  }
});

test('a grown attack still shows itself first and can be got away from, stage by stage', () => {
  for (const k of BOSSES) for (const share of [0.6, 0.3]) {
    const F = lair(k); wound(F, share); run(1.2); slimes.length = 0; slimes.push(F.m); F.m.speed = 0; F.m.rest = 1e9; marks.length = 0;
    const f = G.S; if (F.map === 'mine') at(12, 11);
    let least = Infinity; const seen = new Set(), first = f.hp;
    F.next = 0;
    for (let t = 0; t < 5; t += 1 / 60) {
      G.hurtT = 0; runUpdaters(1 / 60); F.next = Math.max(F.next, 0.5);
      for (const m of marks) if (m.dmg > 0 && !seen.has(m)) { seen.add(m); least = Math.min(least, m.warn ?? Infinity); }
    }
    assert.ok(least >= 0.35, `${k}: nothing lands within a step's time (${least})`);
    assert.ok(seen.size || shots.length || f.hp <= first, k);
  }
});

test('it falls in its own way and leaves the room clear; its music starts with it and ends with it', () => {
  for (const k of BOSSES) {
    const F = lair(k), map = F.map; run(ENTER + 1);
    const c = musicContext(G.S); assert.equal(c.guardian, k); assert.equal(pickTrack(c, {}, () => 0).track.guardian, k, `${k}: its own music`);
    falls.length = 0; slimes.length = 0; slimes.push(F.m); wound(F, 0.001); hitMonster(F.m, 1e9);
    assert.equal(falls.length, 1, `${k} is seen to fall`); assert.ok(!musicContext(G.S).combat, 'and no fight music follows');
    const drawn = collectEntities().filter((e) => Math.abs(e.y - falls[0].y) < 1); assert.ok(drawn.length); for (const e of drawn) placed(e.draw);
    run(FALL + ROOM.out + 0.2); assert.equal(falls.length, 0); assert.equal(moods[map], undefined, `${k}: the room is its own again`);
  }
  assert.equal(pickTrack({ combat: true, boss: true, place: 'hollow', region: 'mines', floor: 12 }, {}, () => 0).track.id, 'boss_01', 'an elite keeps the track it had');
});

test('the air thickens with the mood and is gone with it', () => {
  air.length = 0; const v = { x: 0, y: 0, w: 384, h: 256 };
  for (let i = 0; i < 600; i++) updateAir(1 / 60, { kind: 'emberwyrm', k: 1 }, v);
  const full = air.length; assert.ok(full > 10 && full <= ROOM.air);
  updateAir(1 / 60, null, v); assert.equal(air.length, 0);
});

test('the chains hold the dead with the Gravewarden, those it raises meanwhile too; four rooms leave time to get clear', () => {
  const F = lair('gravewarden'), S = F.D.piece.seal; pin(F, S.x, S.y); use(F, F.pieces[0]); run(0.1); use(F, F.pieces[1]); run(0.05);
  wound(F, 0.6); run(0.1);   // it calls while it is held
  const dead = slimes.filter((o) => o !== F.m); assert.ok(dead.length && dead.every((o) => has(o, 'lairopen')), 'all held');
  run(F.D.piece.open + 0.1); assert.ok(!isOpen(F) && slimes.every((o) => !has(o, 'lairopen')), 'and let go with it');
  for (const k of ['mossmother', 'prismgolem', 'gravewarden', 'tombking']) {
    const R = lair(k); R.next = 0.01; throwOpen(R, 1); run(1.05);
    assert.ok(!isOpen(R) && R.m.still > 0.5 && R.next > R.D.piece.reel, `${k} reels before it strikes`);
  }
});

// 320: the pace of a fight, by what a player has to step out of: ground marked for a blow or still hurting, a shot, a rush,
// or the boss under the floor or in the air.
const threatens = (F) => shots.length > 0 || ['windup', 'charge'].includes(F.m.cs) || untouchable(F.m) || F.m.lift > 0 || marks.some((k) => k.F === F && (k.down ? k.stayDmg > 0 : k.dmg > 0 || k.look === 'tide'));
// Near enough to be noticed, and out of reach.
const inSight = (F) => { const g = MAPS[F.map].grid, r = Math.floor(F.m.y / T); for (const d of [6, -6, 5, -5, 4, -4]) { const x = Math.floor(F.m.x / T) + d; if (g[r]?.[x] !== undefined && !SOLID.has(g[r][x])) return at(x, r); } };
function quietest(F, secs, until = () => false) {
  let calm = 0, most = 0;
  for (let t = 0; t < secs && !until(calm); t += 1 / 30) { G.hurtT = 0; runUpdaters(1 / 30); calm = threatens(F) ? 0 : calm + 1 / 30; most = Math.max(most, calm); }
  return most;
}
test('no guardian goes quiet for long, at any stage (320)', () => {
  for (const k of BOSSES) for (const stage of [1, 2, 3]) {
    const F = lair(k), m = F.m; Object.assign(m, { speed: MONSTERS[k].speed, rest: 0 }); F.next = F.D.move.first; inSight(F);
    if (stage > 1) { m.hp = m.maxHp * (stage === 2 ? 0.6 : 0.3); m.marks = MONSTERS[k].boss.marks.slice(stage - 1); emit('boss:call', { kind: k, m, stage, x: m.x, y: m.y }); }
    const most = quietest(F, 40);
    assert.ok(most <= CALM, `${k}, stage ${stage}: ${most.toFixed(1)} s with nothing to step out of`);
  }
});
test('back on its guard, a guardian answers: the wait it was thrown open in is not waited out again (320)', () => {
  for (const k of BOSSES) {
    const F = lair(k); Object.assign(F.m, { speed: MONSTERS[k].speed }); F.next = F.D.move.every; inSight(F); throwOpen(F, 1); run(1.05); assert.ok(!isOpen(F));
    const calm = quietest(F, 12, (c) => c === 0 && threatens(F)), top = BACK + (F.D.piece.reel || 0) + F.D.move.warn;   // warn: a boss may show it in how it stands, before anything is in the air
    assert.ok(calm <= top, `${k}: ${calm.toFixed(1)} s`); assert.ok(calm > 1 || MONSTERS[k].move === 'charge', `${k}: time to get clear`);
  }
});

// 272: the pieces, the marks and the chains are painted pictures (lair.png, lair-fx.png).
test('every mark shows a picture the sheet has, and a piece looks used, coming back and ready', () => {
  for (const [name, L] of Object.entries(LOOKS)) for (const art of [L.stands, L.falls, L.stay?.art].filter(Boolean)) assert.ok(LAIR_FX.rows.includes(art), `${name}: ${art}`);
  for (const row of ['linkFlat', 'linkEdge', 'shackle']) assert.ok(LAIR_FX.rows.includes(row), row);
  for (const k of LAIR_SHEET.rows) {
    assert.ok(LAIR_SHEET.used.includes(pieceFrame(k, 0, 3)) && LAIR_SHEET.ready.includes(pieceFrame(k, 1, 3)), k);
    assert.equal(pieceFrame(k, 0.9, 3), LAIR_SHEET.half, k);
  }
  assert.ok(LAIR_SHEET.used.includes(pieceFrame('boneabbot', (LAIRS.boneabbot.piece.burns - 0.1) / LAIRS.boneabbot.piece.rest, 0)), 'the candle is alight for as long as its light is');
});
test('a chain runs link by link from one end to the other, turned the way it goes', () => {
  const links = chainLinks(0, 0, 60, 60, 2), [a, b] = [links[0], links.at(-1)];
  assert.ok(Math.hypot(a.x, a.y) < 1 && Math.hypot(b.x - 60, b.y - 60) < 1);
  for (let i = 1; i < links.length; i++) { assert.notEqual(links[i].flat, links[i - 1].flat); const d = Math.hypot(links[i].x - links[i - 1].x, links[i].y - links[i - 1].y); assert.ok(d > 3 && d < 7, `links ${d} apart`); }
  assert.ok(links.every((l) => l.turn >= 1 && l.turn <= 3), 'down to the right');
  assert.ok(chainLinks(0, 0, 60, 60, 0.05).length < links.length, 'it runs out');
});
test('what is drawn of a mark is the ground it covers', () => {
  for (const s of [{ circle: [50, 50, 15] }, { rect: [10, 20, 60, 44] }, { line: [20, 20, 90, 60, 8] }]) {
    const rows = new Map(spans(s).map(([y, a, b]) => [y, [a, b]]));
    for (let y = 0; y < 100; y += 3) for (let x = 0; x < 110; x += 3) {
      if (s.line && Math.min(Math.hypot(x - 20, y - 20), Math.hypot(x - 90, y - 60)) < 12) continue;   // a line's ends are drawn square and strike round
      const [a, b] = rows.get(y) || [0, 0], drawn = x >= a && x < b;
      const sure = [[-2, 0], [2, 0], [0, -2], [0, 2]].map(([i, j]) => inside(s, { x: x + i, y: y + j }));
      if (sure.every(Boolean)) assert.ok(drawn, `${JSON.stringify(s)} at ${x},${y}`);
      if (drawn) assert.ok(inside(s, { x, y }) || sure.some(Boolean), `${JSON.stringify(s)} not at ${x},${y}`);
    }
  }
});

test('the tide wets every floor of its hall but the gap, the landing by the ladder too (295)', () => {
  const F = lair('drownedregent'), map = MAPS.mine; at(12, 11);
  for (const right of [true, false]) {
    marks.length = 0; lairOf('drownedregent').wall(F, right);
    const gap = marks.map((m) => m.shape.rect).sort((p, q) => p[1] - q[1]), lo = gap[0][3], hi = gap[1][1];
    const floor = []; map.grid.forEach((row, y) => row.forEach((v, x) => { if (!SOLID.has(v)) floor.push([x * T + 8, y * T + 8]); }));
    const wet = new Set(), warned = marks.map((m) => m.shape), inside = (r, [x, y]) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
    for (const c of floor) if (c[1] < lo || c[1] > hi) assert.ok(warned.some((s) => inside(s.rect, c)), `${c} is marked before the wave`);
    for (const s of warned) for (const [y, a, b] of spans(s)) for (const x of [a, b - 1]) assert.ok(!SOLID.has(map.grid[Math.floor(y / T)][Math.floor(x / T)]) , 'and no wall is');
    Object.assign(G.S, { x: 12 * T, y: (lo + hi) / 2 }); pin(F, 12 * T, 4 * T);
    for (let i = 0; i < 200; i++) { run(0.05); for (const m of marks) if (m.down && m.stayDmg) for (const c of floor) if (inside(m.shape.rect, c)) wet.add(`${c}`); }
    for (const c of floor) if (c[1] < lo || c[1] > hi) assert.ok(wet.has(`${c}`), `${c} is washed, ${right ? 'from the left' : 'from the right'}`);
  }
});

test('fire leaves the Wyrm\'s mouth and a beam the Golem\'s star; the ground they strike is as it was (295)', () => {
  for (const k of ['emberwyrm', 'prismgolem']) {
    const F = lair(k); at(12, 11); pin(F, 12 * T, 6 * T); marks.length = 0; F.next = 0; run(0.1);
    const m = marks.find((q) => q.jet); assert.ok(m, k);
    assert.deepEqual(m.shape.line.slice(0, 2), [F.m.x, F.m.y], 'struck from its feet, as before');
    F.m.still = 0.1; F.m.face = false; const [x, y] = blowFrom(F.m); assert.ok(F.m.y - y > 20, 'from up its body');
    F.m.face = true; assert.equal(blowFrom(F.m)[0] - F.m.x, F.m.x - x, 'turned with it');
    throwOpen(F, 3); F.m.cs = 'dazed'; assert.equal(blowFrom(F.m), null);
  }
});

test('a panel over the farmer steps aside, unless somebody is there too (295)', () => {
  const home = { x: 8, y: 8, w: 300, h: 60 }, me = { x: 40, y: 20, w: 16, h: 24 };
  assert.equal(stepAside(home, [], 900), null); assert.equal(stepAside(home, [{ ...me, y: 300 }], 900), null);
  assert.equal(stepAside(home, [me], 900), 600); assert.equal(stepAside(home, [me, { ...me, x: 700 }], 900), null);
  assert.equal(stepAside(home, [me], 300), null, 'no room');
});
