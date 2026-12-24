// Roadmap 255: each mine band favours the gear that suits it: every band has a list its depth can drop, a third of its
// drops come from it, the rest from anywhere, and creatures and guardians drop by the floor's band.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { ZONES } from '../src/data/zones.js';
import { BAND_GEAR, BAND_SHARE } from '../src/data/affixes.js';
import { GEAR_BASES } from '../src/data/gear.js';
import { droppable, rollBase } from '../src/systems/gearRolls.js';
import { carried, piece } from '../src/systems/gear.js';
import { MINE, enterMine, floorBand } from '../src/systems/mine.js';
import { freshFarm, withRolls } from './setup.mjs';

const bands = Object.values(ZONES).flatMap((Z) => (Z.bands?.list || []).map((b) => ({ ...b, eff: Z.eff })));

test('every band has its own gear, all of it possible by its last floor and some from its first', () => {
  const own = bands.filter((b) => !b.borrow);
  assert.deepEqual(own.map((b) => b.id).sort(), Object.keys(BAND_GEAR).sort());
  for (const b of own) {
    const first = droppable(b.eff(b.from)), last = droppable(b.eff(b.to));
    for (const k of BAND_GEAR[b.id]) { assert.ok(GEAR_BASES[k], k); assert.ok(last[k], `${k} drops in ${b.name}`); }
    assert.ok(BAND_GEAR[b.id].some((k) => first[k]), `${b.name} from its first floor`);
  }
});

test('a third of a band\'s drops are its own on top of the usual draw; the rest still drop; no band, no lean', () => {
  let s = 7; const rng = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const level = 60, mine = BAND_GEAR.frost, n = 20000, all = droppable(level), total = Object.values(all).reduce((a, b) => a + b, 0);
  const usual = mine.reduce((t, k) => t + (all[k] || 0), 0) / total;
  const share = (band) => { let c = 0; const seen = new Set(); for (let i = 0; i < n; i++) { const k = rollBase(level, band, rng); seen.add(k); if (mine.includes(k)) c++; } return [c / n, seen.size]; };
  const [inFrost, kinds] = share('frost'), [nowhere] = share(null);
  assert.ok(Math.abs(inFrost - (BAND_SHARE + (1 - BAND_SHARE) * usual)) < 0.015, `${inFrost}`);
  assert.ok(Math.abs(nowhere - usual) < 0.015, `${nowhere}`);
  assert.equal(kinds, Object.keys(all).length, 'everything the depth allows still drops');
});

test('a creature on a floor drops by that floor\'s band; the Deep goes by the band it borrows', () => {
  const drop = (map) => { const had = new Set(carried()); withRolls(Array(12).fill(0), () => emit('monster:slain', { kind: 'slime', map, floor: MINE.floor, zone: MINE.zone, boss: true, x: 0, y: 0 })); return piece(carried().find((u) => !had.has(u))).base; };
  freshFarm(); G.S.day = 2; enterMine(55);
  assert.equal(floorBand(), 'frost');
  assert.equal(drop('mine'), BAND_GEAR.frost[0]);
  enterMine(125);
  assert.ok(MINE.borrowed); assert.equal(floorBand(), MINE.borrowed);
  assert.equal(drop('mine'), BAND_GEAR[MINE.borrowed][0]);
  assert.notEqual(drop('gloamwood'), BAND_GEAR[MINE.borrowed][0], 'outside the mines the last floor\'s band does not count');
});

test('guardians and creatures drop at the level of the floor you are on, as its chests do', async () => {
  const { slimes, hitMonster } = await import('../src/systems/monsters.js');
  const slay = (pickOne) => {   // a real creature of the floor, really defeated
    const m = slimes.find(pickOne), had = new Set(carried()); assert.ok(m, `someone on ${MINE.zone} ${MINE.floor}`);
    withRolls(Array(60).fill(0), () => hitMonster(m, 1e6)); const got = Object.keys(G.S.gear.items).filter((x) => !had.has(x)); assert.ok(got.length, 'it dropped');
    return piece(got[got.length - 1]).level;   // the rolled piece comes last: these dice also give the plain find (DROP_POOL), always common
  };
  freshFarm(); G.S.day = 2;
  for (const Z of ['hollow', 'cavern']) for (const b of ZONES[Z].bands.list.filter((x) => x.guardian)) {
    G.S.gear.items = Object.fromEntries(Object.entries(G.S.gear.items).filter(([k]) => k === 'oldblade'));
    enterMine(b.to, Z);
    assert.equal(slay((m) => m.boss), ZONES[Z].eff(b.to), `${b.name}'s guardian`);
  }
  for (const [Z, n] of [['hollow', 13], ['cavern', 4], ['vent', 2], ['peak', 2]]) {
    const open = (m) => !m.boss && !m.hidden && !m.shell && !m.bs && !m.ph;   // one a blow can reach
    let day = 2; do { G.S.day = day++; enterMine(n, Z); } while (!slimes.some(open) && day < 40);
    assert.equal(slay(open), ZONES[Z].eff(n), `${Z} ${n}`);
  }
});
