// Roadmap 454: both farmers walk by the same rules (systems/pace.js). What a player would notice breaking: farmer two not
// running, a shared drink or the wind that changes only one of you, or your slime slowing them.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G, asSecond } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { runUpdaters } from '../src/core/registry.js';
import { RUN, WALK } from '../src/data/animation.js';
import { DUNES, within } from '../src/data/dunes.js';
import { WIND, windy } from '../src/data/dunewinds.js';
import { MAPS } from '../src/data/maps.js';
import { STABLE } from '../src/data/upgrades.js';
import { join, leave, asThem, partnerKeys, asPartnerStats } from '../src/systems/partner.js';
import { speedMult } from '../src/systems/buffs.js';
import { pace, stride } from '../src/systems/pace.js';
import { apply, value, flag } from '../src/systems/status/index.js';
import { blocked, placePlayer } from '../src/systems/world.js';
import { giveGear, equip } from '../src/systems/gear.js';
import '../src/systems/player.js';
import '../src/systems/dunewinds.js';
import { freshFarm } from './setup.mjs';

const asP2 = (fn) => { let v; asThem(() => { v = fn(); }); return v; };
const DT = 1 / 60;
// Three free tiles in a row on a map, far enough from its edge, where `ok` holds.
function lane(map, ok = () => true) {
  const g = MAPS[map].grid, free = (x, y) => !blocked(x * T + 8, y * T + 12, undefined, map) && !MAPS[map].exits?.[`${x},${y}`];
  for (let y = 2; y < g.length - 2; y++) for (let x = 2; x < g[0].length - 6; x++) if (ok(x, y) && [0, 1, 2, 3, 4].every((i) => free(x + i, y))) return { x: x * T + 8, y: y * T + 12 };
  throw new Error(`no lane on ${map}`);
}
// How far each goes to the right in half a second, from the same spot.
function walk(at, { run = false, secs = 0.5 } = {}) {
  Object.assign(G.S, at, { dir: 'right' }); Object.assign(G.P2, at, { map: G.S.map, dir: 'right', anim: null });
  G.keys = { right: true, run }; partnerKeys({ right: true, run });
  for (let t = 0; t < secs - 1e-9; t += DT) runUpdaters(DT);
  G.keys = {}; partnerKeys({}); runUpdaters(DT);
  return [G.S.x - at.x, G.P2.x - at.x];
}
const same = ([a, b]) => assert.ok(a > 5 && Math.abs(a - b) < 0.01, `you ${a}, farmer two ${b}`);

beforeEach(() => { freshFarm(); G.keys = {}; G.riding = false; placePlayer('farm', 12, 8, 'down'); leave(); join(); G.P2.anim = null; G.dialog.p2 = false; });

test('walking and running, they cover the same ground, and a run is the faster', () => {
  const at = lane('farm'), w = walk(at), r = walk(at, { run: true });
  same(w); same(r);
  assert.ok(Math.abs(r[1] / w[1] - RUN.speed) < 0.05);
});

test('a run is paid from the runner\'s own energy, and worn out they walk', () => {
  const P = G.S.partner, mine = G.S.energy, theirs = P.energy;
  asThem(() => { for (let i = 0; i < RUN.every; i++) stride(G.P2, 1, { held: true }); });
  assert.equal(P.energy, theirs - 1); assert.equal(G.S.energy, mine);
  P.energy = 0;
  assert.equal(asP2(() => stride({ ease: 1 }, DT, { held: true }).running), false);
  assert.equal(P.energy, 0);
});

test('a shared drink speeds both, and so do the boots worn', () => {
  apply('player', 'drink', { until: 1e6, params: { levels: { speed: 1 } } });
  assert.ok(speedMult() > 1); assert.equal(asP2(speedMult), speedMult()); same(walk(lane('farm')));
});

test('the cleats grip for both', async () => {
  const { ICE } = await import('../src/data/hollow.js'), at = lane('farm'), x = Math.floor(at.x / T), y = Math.floor(at.y / T);
  for (let i = -1; i < 6; i++) MAPS.farm.grid[y][x + i] = ICE.tile;
  const slid = walk(at, { secs: 0.25 })[1];
  equip(giveGear('icecleats'));
  const firm = walk(at, { secs: 0.25 });
  assert.ok(firm[1] > slid, 'a firm step from the start'); same(firm);
});

test('what a creature did to you slows, weakens and holds you, not farmer two', () => {
  apply('player', 'slimed'); apply('player', 'overheated'); apply('player', 'knockeddown');
  assert.ok(speedMult() < 1); assert.equal(asP2(speedMult), 1);
  assert.ok(value('energyCost') > 1); assert.equal(asP2(() => value('energyCost')), 1);
  assert.equal(flag('player', 'noAttack'), true); assert.equal(asP2(() => flag('player', 'noAttack')), false);
  const [a, b] = walk(lane('farm')); assert.ok(b > a * 1.2);
  assert.equal(asPartnerStats(asSecond), true); assert.equal(asSecond(), false);
});

test('the wind over the Dunes slows whoever is out in it', () => {
  while (!windy(G.S.day)) G.S.day++;
  const open = lane(DUNES.map, (x, y) => !within(DUNES.settled, x, y));
  assert.ok(open); Object.assign(G.P2, open, { map: DUNES.map });
  assert.equal(speedMult(), 1, 'you are on the farm');
  assert.ok(Math.abs(asP2(speedMult) - (1 - WIND.slow)) < 1e-9);
});

test('the horse is as fast under either', () => {
  assert.equal(asP2(() => pace(true)), pace(true)); assert.equal(pace(true), WALK.speed * STABLE.speed);
});
