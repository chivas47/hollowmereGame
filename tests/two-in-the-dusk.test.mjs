// Roadmap 452 and 453: the places with a visit of their own (the catacombs, the north tomb, Gloamwood's stone, the
// Briarwild, Mournfield, the Dunes, the Sun Vault, the Sunless Stair) in two-player. What a player would notice breaking:
// a fight or a puzzle started over because the other farmer came or went, and traps and fights that see only you.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G, me } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { emit, on } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { CATA, BARROW, GATES, GATE, GATE_OPEN, CRUMBLE, SPIKES, spikeUp } from '../src/data/catacombs.js';
import { BRIARWILD as B, ROOT_KEYS, TUSSOCK, BRIAR } from '../src/data/briarwild.js';
import { DUNES as D, VAULT as V } from '../src/data/dunes.js';
import { NIGHT } from '../src/data/duskmarch.js';
import { YARD } from '../src/data/mournfield.js';
import { STAIR } from '../src/data/sunstair.js';
import { TILE } from '../src/data/tiles.js';
import { join, leave, asThem, visitOver, asOneOn } from '../src/systems/partner.js';
import { placePlayer } from '../src/systems/world.js';
import { slimes, creaturesOn, clearCreatures } from '../src/systems/monsters.js';
import { run as cata, lightLamp, pullLever, useBrazier, setPieces } from '../src/systems/catacombs.js';
import { run as briar, setBriar, useFire } from '../src/systems/briarwild.js';
import { run as dunes, fightIn, useSkull, rest } from '../src/systems/dunes.js';
import { run as yard, turnMourner } from '../src/systems/graveyard.js';
import { enterHall, here, beamOn } from '../src/systems/sunstair.js';
import { enterMine } from '../src/systems/mine.js';
import { floorGoal } from '../src/systems/floors.js';
import '../src/systems/duskmarch.js';
import '../src/systems/lairs.js';
import { freshFarm } from './setup.mjs';

const stand = (who, x, y) => Object.assign(who, { x: x * T + 8, y: y * T + 12 });
const you = (map, x, y) => { placePlayer(map, x, y, 'up'); emit('map:changed', map); };
const two = (map, x, y) => asThem(() => you(map, x, y));
const tick = (s = 0.01, dt = 0.05) => { for (let t = 0; t < s - 1e-9; t += dt) runUpdaters(Math.min(dt, s)); };
const tile = (map, [x, y]) => MAPS[map].grid[y][x];
const where = (f) => [f.map, Math.floor(f.x / T), Math.floor(f.y / T)].join();
const calm = () => { G.hurtT = 0; if (G.P2) G.P2.hurtT = 0; };
let said = []; on('toast', (m) => said.push([G.partnerActing ? 'p2' : 'you', m]));
const told = (who, part) => said.some(([w, m]) => w === who && m.includes(part));
beforeEach(() => {
  leave(); freshFarm(); emit('game:loaded'); slimes.length = 0;
  Object.assign(G, { paused: false, keys: {}, lock: false, cut: null, hurtT: 0, graceT: 0, block: 0, dialog: { you: false, p2: false } });
  G.S.partner.picked = true; G.S.time = 720; placePlayer('farm', 20, 15, 'down'); join();
  G.S.hp = G.S.maxHp = 1000; G.S.partner.hp = G.S.partner.maxHp = 1000; said = [];
});

test('a visit starts over as you come in alone or the last one leaves, never as one of two comes or goes', () => {
  assert.ok(visitOver('crypt', 'farm')); you('crypt', 41, 75); assert.ok(visitOver('crypt', 'crypt'));
  assert.equal(asThem(() => {}) ?? visitOver('crypt', 'farm'), false, 'you are still in it');
  two('crypt', 41, 75); asThem(() => assert.equal(visitOver('crypt', 'crypt'), false)); assert.equal(visitOver('crypt', 'crypt'), false);
  G.S.map = 'farm'; assert.equal(visitOver('crypt', 'farm'), false, 'farmer two is');
  assert.equal(asOneOn('crypt', () => me().map), 'crypt'); assert.equal(asOneOn('beach', () => 1), undefined);
});

test('the crypt: levers half pulled and a room woken stay as farmer two comes and goes, and are gone with both', () => {
  you('crypt', 41, 72); tick(); pullLever(CATA.order[0]); const n = creaturesOn('crypt').length, zones = cata.zones.size; assert.ok(zones);
  two('crypt', 41, 75); two('village', 12, 13);
  assert.deepEqual([cata.pulled.length, cata.zones.size, creaturesOn('crypt').length], [1, zones, n]);
  two('crypt', 41, 75); you('farm', 20, 15); tick(); assert.equal(cata.pulled.length, 1, 'farmer two is still down there');
  two('village', 12, 13); assert.deepEqual([cata.pulled.length, cata.zones.size], [0, 0]);
});

for (const together of [true, false]) {
  const who = together ? 'with both there' : 'on their own';
  test(`the crypt's spikes and cracked floor act on farmer two ${who}`, () => {
    if (together) you('crypt', 41, 72);
    const [x0, y0] = CATA.spikes.rect; two('crypt', x0, y0); assert.equal(tile('crypt', [x0, y0]), SPIKES);
    cata.t = 0; while (!spikeUp(x0, cata.t + 0.01)) cata.t += 0.01; tick();
    assert.ok(G.S.partner.hp < 1000); assert.equal(G.S.hp, 1000);
    let at; MAPS.crypt.grid.forEach((r, y) => r.forEach((t, x) => { if (!at && t === CRUMBLE) at = [x, y]; }));
    stand(G.P2, ...at); calm(); const hp = G.S.partner.hp; tick(CATA.gallery.fall + 0.1);
    assert.equal(where(G.P2), `crypt,${CATA.gallery.back.x},${CATA.gallery.back.y}`); assert.ok(G.S.partner.hp < hp); assert.ok(told('p2', 'floor gives way'));
    assert.equal(tile('crypt', at), CRUMBLE, 'and it mends'); assert.equal(G.S.hp, 1000);
  });
}

test('the choir: farmer two alone starts it, its gate never falls on the other, and both are told', () => {
  Object.assign(G.S.dusk.cata, { sconces: [0, 1, 2, 3, 4, 5, 6, 7], levers: true, gallery: true }); setPieces();
  you('crypt', ...GATES.sealedIn[1]); two('crypt', 41, 28); tick();
  assert.equal(cata.fight, 'waves'); assert.equal(tile('crypt', GATES.sealedIn[1]), GATE);
  assert.ok(Math.hypot(G.S.x - G.P2.x, G.S.y - G.P2.y) <= 2 * T, 'set down beside them'); assert.ok(told('you', 'gates slam') && told('p2', 'gates slam'));
});

test('the choir can be tried again when whoever was in it is carried out while the other waits outside', () => {
  Object.assign(G.S.dusk.cata, { sconces: [0, 1, 2, 3, 4, 5, 6, 7], levers: true, gallery: true }); setPieces();
  two('crypt', 41, 50); you('crypt', 41, 28); tick(); assert.equal(cata.fight, 'waves');
  you('clinic' in MAPS ? 'clinic' : 'village', 5, 5); tick();
  assert.equal(cata.fight, null); assert.equal(G.S.dusk.cata.waves, false); assert.equal(tile('crypt', GATES.sealedIn[0]), GATE_OPEN);
  asThem(() => stand(me(), 41, 28)); tick(); assert.equal(cata.fight, 'waves', 'farmer two walks in');
});

test('the Gravewarden is not beaten because its foe was carried out', () => {
  Object.assign(G.S.dusk.cata, { sconces: [0, 1, 2, 3, 4, 5, 6, 7], levers: true, gallery: true, waves: true }); setPieces();
  two('crypt', 41, 50); you('crypt', 41, 12); tick(); assert.equal(cata.fight, 'boss'); assert.ok(slimes.includes(cata.boss));
  you('village', 12, 13); tick();
  assert.deepEqual([cata.fight, G.S.dusk.cata.boss, creaturesOn('crypt').some((m) => m.kind === 'gravewarden')], [null, false, false]);
});

test('the north tomb: lamps burn on, and go out, for farmer two alone', () => {
  you('barrow', BARROW.land.x, BARROW.land.y); two('barrow', BARROW.land.x, BARROW.land.y); lightLamp(0);
  you('farm', 20, 15); assert.equal(cata.lamps.size, 1); tick(BARROW.burn + 0.5, 0.25); assert.equal(cata.lamps.size, 0); assert.ok(told('p2', 'goes out'));
});

test('each of you rests once a visit at the brazier, the fire ring and the water', () => {
  for (const [map, use, set] of [['crypt', useBrazier, () => cata.warmed], ['briarwild', useFire, () => briar.warmed], ['desert', rest, () => dunes.rested]]) {
    you(map, 41, 51); two(map, 41, 51); G.S.hp = G.S.partner.hp = 5; use(); assert.deepEqual([G.S.hp, G.S.partner.hp], [1000, 5], map);
    asThem(use); assert.equal(G.S.partner.hp, 1000, map); assert.equal(set().size, 2);
    two('village', 12, 13); two(map, 41, 51); assert.deepEqual([...set()], ['you'], `${map}: a new visit for them alone`);
  }
});

test('the Briarwild: a tussock sinks under farmer two alone, and under both', () => {
  let at; MAPS.briarwild.grid.forEach((r, y) => r.forEach((t, x) => { if (!at && t === TUSSOCK) at = [x, y]; }));
  two('briarwild', ...at); tick(B.fen.sink + 0.1); assert.equal(where(G.P2), `briarwild,${B.fen.back.x},${B.fen.back.y}`); assert.ok(G.S.partner.hp < 1000);
  tick(B.fen.rise + 0.1); you('briarwild', ...at); stand(G.P2, ...at); calm(); said = []; tick(B.fen.sink + 0.1);
  assert.equal(where(G.S), where(G.P2)); assert.ok(G.S.hp < 1000); assert.ok(told('you', 'tussock') && told('p2', 'tussock'));
});

test('the Briarwild: nests half smashed stay as farmer two comes and goes, and they swarm at farmer two', () => {
  you('briarwild', 4, 4); briar.nests[0] = 1; two('briarwild', 4, 4); two('village', 12, 13); assert.equal(briar.nests[0], 1);
  two('briarwild', B.combs.nests[0][0], B.combs.nests[0][1] + 1); you('farm', 20, 15); clearCreatures('briarwild'); tick(0.2);
  assert.ok(creaturesOn('briarwild').some((m) => m.kind === 'wasp')); assert.equal(briar.nests[0], 1);
});

test('the Turnabout: each finds their own way through', () => {
  you('briarwild', 14, 28); two('briarwild', 14, 28); tick();
  const [x, y] = B.turn.gaps.north; stand(G.S, x, y); tick(); assert.deepEqual([briar.ways.you.step, briar.ways.p2.step], [1, 0]);
  stand(G.P2, x, y); tick(); assert.equal(briar.ways.p2.step, 1); assert.ok(briar.ways.p2.inside === false); tick();
  const [wx, wy] = B.turn.gaps.east; stand(G.P2, wx, wy); tick(); assert.deepEqual([briar.ways.you.step, briar.ways.p2.step], [1, 0]);
  assert.equal(where(G.P2), `briarwild,${B.turn.outside.x},${B.turn.outside.y}`);
});

test('the Thornback wakes for farmer two alone, and sleeps again when they are carried out', () => {
  G.S.dusk.briar.roots = [...ROOT_KEYS]; setBriar(); you('briarwild', 4, 4); two('briarwild', B.heart.in - 1, 27); tick();
  assert.ok(briar.boss); assert.equal(tile('briarwild', B.heart.gate.at(-1)[0]), BRIAR);
  two('village', 12, 13); tick(); assert.equal(briar.boss, null); assert.equal(G.S.dusk.briar.boss, false); assert.equal(tile('briarwild', B.heart.gate.at(-1)[0]), TILE.path);
});

test('the Dunes: the fight at the ribs goes on as the other comes and goes, and ends for farmer two alone', () => {
  you('desert', 12, 33); useSkull(); const F = fightIn('desert'); assert.ok(F); two('desert', 12, 33); two('town', 20, 9); assert.equal(fightIn('desert'), F);
  two('desert', 12, 33); you('sunvault', V.land.x, V.land.y); assert.equal(fightIn('desert'), F);
  for (let i = 0; i < 9 && fightIn('desert'); i++) { clearCreatures('desert'); tick(); }
  assert.ok(G.S.dunes.discs.includes('ribs')); assert.equal(creaturesOn('sunvault').length, 0);
});

test('the Dunes: the dead walk at night, a place is found and the court rises for farmer two alone', () => {
  two('desert', 12, 33); const n = creaturesOn('desert').length; tick(); assert.ok(G.S.dunes.found.includes('ribs'));
  G.S.time = D.night.from; tick(); assert.ok(creaturesOn('desert').length > n); assert.ok(told('p2', 'The dead walk'));
  two('sunvault', 17, 7); tick(); assert.ok(fightIn('sunvault')); assert.ok(told('p2', 'court of the sun'));
  you('sunvault', V.land.x, V.land.y); assert.ok(fightIn('sunvault'));
});

test('Mournfield: the dead rise after dark, and the founders\' tomb opens, for farmer two alone', () => {
  two('mournfield', 20, 20); G.S.time = NIGHT.from; clearCreatures('mournfield'); tick(); assert.ok(creaturesOn('mournfield').length); assert.ok(told('p2', 'The dead are rising'));
  asThem(() => YARD.mourners.forEach((m, i) => { while (yard.sides[i] !== m.side && !yard.guard) turnMourner(i); })); assert.ok(yard.guard);
  you('farm', 20, 15); assert.ok(yard.guard, 'you changing map elsewhere leaves it be');
  for (const m of yard.guard) slimes.splice(slimes.indexOf(m), 1); tick(); assert.ok(yard.open);
});

test('the Sunless Stair: the sun burns the dead with farmer two alone down there', () => {
  asThem(() => enterHall(1)); const m = here.foes[0], [a, b] = beamOn(STAIR.map); assert.ok(a && b);
  Object.assign(m, { x: a[0] * T + 8, y: a[1] * T + 12, hp: 1e6, maxHp: 1e6, still: 99 }); tick(STAIR.burn.every + 0.1);
  assert.ok(m.hp < 1e6);
});

test('453: the floor\'s goal is asked where a farmer is', () => {
  enterMine(6, 'hollow', 'key'); assert.match(floorGoal('mine'), /./); two('mine', 2, 1); you('farm', 20, 15);
  assert.equal(floorGoal('farm'), null); assert.match(floorGoal(G.P2.map), /./);
});
