// Roadmap 161: every cave band looks, moves and sounds like its own place (data/caveMood.js): its rocks, the litter on
// its floor, what hangs from its rock faces, what floats in its air, the colour of its dark, its footsteps and sounds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAVE_MOOD, decorAt, tileRoll, RING, ringOf } from '../src/data/caveMood.js';
import { BANDS } from '../src/data/hollow.js';
import { CAVERN_BANDS } from '../src/data/sunken.js';
import { VENT_BANDS, PEAK_BANDS } from '../src/data/climbs.js';
import { STEPS } from '../src/data/atmosphere.js';
import { FLOOR, HANG, DRESS } from '../src/render/caveDecor.js';
import { ambienceScene } from '../src/systems/ambienceDirector.js';
import { updateMotes } from '../src/systems/caveMood.js';
import { readFileSync } from 'node:fs';

const LOOKS = [...BANDS, ...CAVERN_BANDS, ...VENT_BANDS, ...PEAK_BANDS].map((b) => b.look).filter(Boolean);

test('every band of every mine has a mood, and every piece it names is drawn', () => {
  for (const look of [...LOOKS, 'ember', 'peak', 'sewer']) {
    const m = CAVE_MOOD[look];
    assert.ok(m, `${look} has a mood`);
    for (const k of m.decor.kinds) assert.equal(typeof FLOOR[k], 'function', `${look}: floor piece ${k}`);
    for (const k of m.hang.kinds) assert.equal(typeof HANG[k], 'function', `${look}: hanging ${k}`);
    assert.equal(typeof DRESS[m.rock.dress], 'function', `${look}: rock dress ${m.rock.dress}`);
    assert.ok(STEPS[m.steps], `${look}: footsteps ${m.steps}`);
    assert.match(m.dark, /^\d+,\d+,\d+$/, `${look}: dark colour`);
    assert.ok(['drift', 'fall', 'rise', 'twinkle', 'gust'].includes(m.motes.kind), `${look}: motes`);
    assert.ok(m.decor.rate > 0 && m.decor.rate <= 0.25, `${look}: litter, not a carpet`);
  }
});

test('no two bands of the Hollow share a rock dress and a floor litter: each reads as its own place', () => {
  const seen = new Set();
  for (const b of BANDS.filter((x) => x.look)) {
    const m = CAVE_MOOD[b.look], key = `${m.rock.dress}/${m.decor.kinds[0]}/${m.motes.kind}/${m.dark}`;
    assert.ok(!seen.has(key), `${b.name} looks like another band`); seen.add(key);
  }
});

test('decor is placed by the tile, the same every time (a tile repainted in place keeps its piece), near its rate', () => {
  assert.equal(decorAt('frost', 12, 9), decorAt('frost', 12, 9));
  assert.equal(tileRoll(3, 4, 1), tileRoll(3, 4, 1));
  let n = 0, all = 0;
  for (let y = 0; y < 60; y++) for (let x = 0; x < 60; x++) { all++; if (decorAt('root', x, y)) n++; }
  assert.ok(Math.abs(n / all - CAVE_MOOD.root.decor.rate) < 0.03, `share ${(n / all).toFixed(3)}`);
  assert.equal(decorAt('nowhere', 1, 1), null, 'a look with no mood has none');
});

test('each band sounds like itself: lava in the Rifts, water lapping in the flooded caves, no drips where it is hot', () => {
  const at = (look) => ambienceScene({ area: 'cave', look, sky: false, weather: 'sun', wet: false, near: {}, now: 0 });
  const calls = (sc) => sc.calls.map((c) => c.call);
  const magma = at('magma'), flooded = at('flooded'), plain = at(null);
  assert.ok(magma.beds.lava > 0 && magma.beds.hum > 0); assert.ok(!calls(magma).includes('drip')); assert.ok(calls(magma).includes('bubble'));
  assert.ok(flooded.beds.lap > 0); assert.ok(calls(flooded).includes('drip'));
  assert.equal(plain.beds.lava, 0); assert.ok(calls(plain).includes('drip'), 'a plain cave still drips');
  assert.ok(calls(at('crystal')).includes('chime')); assert.ok(calls(at('root')).includes('creak'));
  assert.ok(calls(at('frost')).includes('icecrack')); assert.ok(at('frost').beds.wind > 0);
  assert.ok(calls(at('crypt')).includes('moan')); assert.ok(calls(at('veins')).includes('rumble'));
  const field = ambienceScene({ area: 'wild', look: null, sky: true, weather: 'sun', wet: false, season: 'Summer', time: 'morning', near: {}, now: 0 });
  assert.equal(field.beds.lava, 0); assert.equal(field.beds.lap, 0);
});

test('motes: the air fills on arrival, never past its count, and empties where there is no mood', () => {
  const view = { x: 0, y: 0, w: 384, h: 256 };
  const m = updateMotes(0.016, CAVE_MOOD.frost, view);
  assert.ok(m.length >= CAVE_MOOD.frost.motes.n * 0.9, `filled at once: ${m.length}`);
  for (let i = 0; i < 600; i++) updateMotes(0.016, CAVE_MOOD.frost, view);
  assert.ok(m.length <= CAVE_MOOD.frost.motes.n);
  assert.equal(updateMotes(0.016, null, view).length, 0);
});

// Roadmap 162: each band's walls are built their own way (tools/sprites/terrain.py WALL), not one lumpy rock recoloured.
test('every band look has its own wall style in the terrain builder', () => {
  const src = readFileSync(new URL('../tools/sprites/terrain.py', import.meta.url), 'utf8');
  const block = src.slice(src.indexOf('WALL = {'), src.indexOf('}', src.indexOf('WALL = {')));
  const styles = Object.fromEntries([...block.matchAll(/'(\w+)': \('(\w+)', '(\w+)'/g)].map((m) => [m[1], `${m[2]}/${m[3]}`]));
  for (const look of LOOKS) assert.ok(styles[look], `${look} has a wall style`);
  const hollow = BANDS.filter((b) => b.look).map((b) => styles[b.look]);
  assert.equal(new Set(hollow).size, hollow.length, 'no two Hollow bands share walls');
});

// Roadmap 163: the ring of dark lets you see the room (it was clear to 18 px and 88% black past 120 px, seven tiles).
test('the ring of dark: every band sees further than before, bright bands further still, the Veins and Necropolis less', () => {
  for (const look of [...LOOKS, 'ember', 'sewer', 'rock', null]) {
    const r = ringOf(look);
    assert.ok(r.inner > 18 && r.outer > 120 && r.alpha < 0.88, `${look}: wider and softer than the old ring`);
    assert.ok(r.inner < r.outer && r.alpha > 0.5, `${look}: still a cave, still dark at the edge`);
  }
  assert.deepEqual(ringOf('root'), RING, 'no ring of its own: the plain one');
  for (const look of ['magma', 'frost', 'crystal', 'sand']) assert.ok(ringOf(look).outer > RING.outer, `${look} sees further`);
  for (const look of ['veins', 'necropolis']) assert.ok(ringOf(look).outer < RING.outer && ringOf(look).alpha > RING.alpha, `${look} closes in`);
});
