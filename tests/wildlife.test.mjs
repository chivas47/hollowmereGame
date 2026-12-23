// Roadmap 92a (Nuno, November 2026): the village pen's sheep and cows live (they graze, walk, call, inside the
// rails), and birds and pen animals are drawn from sheets of their own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { collectEntities, runUpdaters } from '../src/core/registry.js';
import { emit } from '../src/core/events.js';
import { BIRDS_SHEET, DUCKS_SHEET, PENSTOCK } from '../src/data/sprites.js';
import { MAPS } from '../src/data/maps.js';
import { drawLakeDuck } from '../src/render/wildlife.js';
import '../src/render/tiles.js';
import { WILDLIFE } from '../src/data/atmosphere.js';
import { RANCH_PEN } from '../src/data/ranch.js';
import { penHerd, penBounds, stepPen, penFrame } from '../src/systems/pen.js';
import { birdFrame, duckFrame, faunaNow, DUCK_BEATS } from '../src/systems/atmosphere.js';
import { BIRD_SPECIES, BIRD_PLACES, birdsFor } from '../src/data/atmosphere.js';
import { freshFarm } from './setup.mjs';

const size = (name) => { const b = readFileSync(new URL(`../assets/sprites/${name}.png`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test('the sheets have the frames and bands the code draws', () => {
  assert.deepEqual(size('birds'), [BIRDS_SHEET.size * BIRDS_SHEET.columns, BIRDS_SHEET.size * BIRDS_SHEET.rows.length]);
  assert.deepEqual(size('ducks'), [DUCKS_SHEET.size * DUCKS_SHEET.columns, DUCKS_SHEET.size * DUCKS_SHEET.rows.length]);
  assert.deepEqual(size('penstock'), [PENSTOCK.size * 8, PENSTOCK.size * PENSTOCK.rows.length]);
});

test('215: a duck swims, feeds and preens in turn, one frame of its sheet at a time', () => {
  const seen = new Set();
  for (let t = 0; t < DUCK_BEATS.every; t += 0.1) { const f = duckFrame({ bob: t }); assert.ok(f >= 0 && f < DUCKS_SHEET.columns); seen.add(f); }
  assert.equal(seen.size, DUCKS_SHEET.columns);
});

test('215: the ducks are somewhere else tomorrow (a typo seeded every map and day alike)', () => {
  const at = (day) => { freshFarm({ day, map: 'mere', weather: 'sun', time: 600 }); runUpdaters(0); return faunaNow().ducks.map((d) => [d.x, d.y].join()).join(' '); };
  assert.ok(at(33).length); assert.notEqual(at(33), at(34)); assert.equal(at(33), at(33));
});

test('lake ducks have distinct mallard drake, hen and young palettes', () => {
  const draws = (female, young, left = false) => {
    const seen = [], c = { fillStyle: '', fillRect(x, y, w, h) { seen.push([this.fillStyle, x, y, w, h]); } };
    drawLakeDuck(c, 20, 20, left, young, female);
    return seen;
  };
  const colors = (draws) => new Set(draws.map(([color]) => color));
  const drakeDraws = draws(false, false), henDraws = draws(true, false), ducklingDraws = draws(false, true);
  const drake = colors(drakeDraws), hen = colors(henDraws), duckling = colors(ducklingDraws);
  assert.ok(drake.has('#24764b') && drake.has('#884b32') && drake.has('#286b9b'));
  assert.ok(hen.has('#725138') && hen.has('#39739a'));
  assert.ok(duckling.has('#b58b55'));
  for (const duck of [drakeDraws, henDraws, ducklingDraws]) {
    assert.ok(duck.some(([color]) => color === 'rgba(50,101,119,.62)') && duck.some(([color]) => color === 'rgba(112,160,169,.48)'), 'the waterline shades across the lower hull');
    assert.ok(duck.some(([color]) => color === 'rgba(24,66,79,.20)'), 'a soft submerged shadow anchors the duck in the lake');
  }
  for (const duck of [drakeDraws, henDraws, ducklingDraws]) assert.ok(duck.some(([color]) => color === '#493b2d'), 'the eye sits back from the bill');
  assert.ok(henDraws.some(([color, x, y]) => color === '#51402f' && x === 23 && y === 18), 'the dark feather pixel touches the hen body');
  assert.equal(WILDLIFE.ducks.speed, 1);
  assert.ok(!drakeDraws.some(([color, , , w, h]) => color === '#f4ead2' && w > 1 && h > 1), 'the drake has no blocky white neck patch');
  assert.ok(!drakeDraws.some(([color, , , w]) => color.startsWith('rgba(255,255,255') && w > 2), 'the wake is broken into short ripples');
  const mirrored = draws(false, false, true).map(([color, x, y, w, h]) => [color, 40 - x - w, y, w, h]);
  assert.deepEqual(mirrored, drakeDraws);
});

test('the pen animals stay inside the rails for a long afternoon, and graze, walk and call', () => {
  freshFarm();
  G.S.map = 'village'; emit('map:changed', 'village');
  const herd = penHerd(), b = penBounds(), seen = new Set(), frames = new Set();
  assert.equal(herd.length, RANCH_PEN.sheep.length + RANCH_PEN.cows.length);
  assert.deepEqual([...new Set(herd.map((a) => a.kind))].sort(), ['cow', 'sheep']);
  for (let t = 0; t < 600; t += 0.05) {
    stepPen(0.05);
    for (const a of herd) {
      assert.ok(a.x >= b.left - 0.01 && a.x <= b.right + 0.01 && a.y >= b.top - 0.01 && a.y <= b.bottom + 0.01, `${a.kind} at ${a.x.toFixed(1)},${a.y.toFixed(1)} stays in the pen`);
      seen.add(a.state); frames.add(penFrame(a));
    }
  }
  for (const s of ['graze', 'walk', 'stand', 'call']) assert.ok(seen.has(s), `they ${s}`);
  for (const f of frames) assert.ok(f >= 0 && f < 8);
  assert.ok(frames.has(1) && frames.has(4) && frames.has(5) && frames.has(6), 'walk beats and grazing both show');
});

test('the pen front fence sorts in front of animals inside and behind people outside', () => {
  freshFarm();
  G.S.map = 'village';
  const y = (RANCH_PEN.box[3] * T) + 14;
  assert.ok(collectEntities().some((entity) => entity.y === y), 'the fence front has a y-sort position at its ground line');
  G.S.map = 'farm';
  assert.ok(!collectEntities().some((entity) => entity.y === y), 'the village fence is not drawn on other maps');
});

test('a bird pecks, looks and hops on the ground, and flaps through its wing frames when it flies off', () => {
  const ground = new Set(['peck', 'look', 'hop', 'stand'].flatMap((mode) => [0, 0.2, 0.4, 0.6].map((peck) => birdFrame({ mode, peck, flee: false }))));
  assert.ok(ground.has(0) && ground.has(1) && ground.has(2) && ground.has(3));
  assert.deepEqual([0.02, 0.17, 0.31, 0.5].map((peck) => birdFrame({ mode: 'peck', peck })), [8, 2, 8, 0], 'it bends on the way down and back up');
  assert.equal(birdFrame({ mode: 'preen', peck: 0 }), 9);
  const air = new Set([0, 0.05, 0.2, 0.27, 0.34, 0.41].map((age) => birdFrame({ flee: true, age })));
  assert.ok(air.has(4) && air.has(5) && air.has(6) && air.has(7), [...air].join());
});

// Roadmap 92b (Nuno): different birds on the island and in each biome, season and weather.
const kinds = (...a) => birdsFor(...a).map(([k]) => k).sort();
test('every species has a row of its own on the sheet, and colours for the code art', () => {
  for (const [k, sp] of Object.entries(BIRD_SPECIES)) {
    assert.equal(BIRDS_SHEET.rows.filter((row) => row === k).length, 1, `${k} is on the sheet`);
    assert.equal(sp.colors.length, 2, k);
  }
  for (const list of Object.values(BIRD_PLACES)) for (const [k] of list) assert.ok(BIRD_SPECIES[k], k);
  assert.ok(new Set(Object.values(BIRD_SPECIES).map((s) => s.shape)).size >= 5, 'five shapes, not one recoloured');
});
test('each place has its own birds', () => {
  assert.deepEqual(kinds('beach', 'Summer', 'sun'), ['gull']);
  assert.deepEqual(kinds('island', 'Summer', 'sun'), ['gull', 'lorikeet', 'parrot']);
  assert.deepEqual(kinds('desert', 'Summer', 'sun'), ['quail']);
  assert.ok(kinds('mountain', 'Summer', 'sun').includes('finch'));
  assert.ok(!kinds('farm', 'Summer', 'sun').includes('parrot') && !kinds('island', 'Summer', 'sun').includes('sparrow'));
  assert.deepEqual(kinds('mine', 'Summer', 'sun'), [], 'none underground');
});
test('seasons change who is about: robins in spring, blue tits in summer, bullfinches and crows in winter', () => {
  assert.ok(kinds('forest', 'Spring', 'sun').includes('robin'));
  assert.ok(kinds('farm', 'Summer', 'sun').includes('bluetit') && !kinds('farm', 'Winter', 'snow').includes('bluetit'));
  assert.ok(kinds('farm', 'Winter', 'snow').includes('bullfinch') && kinds('farm', 'Winter', 'snow').includes('crow'));
});
test('weather: no birds in a storm, only crows and gulls in rain and mist', () => {
  assert.deepEqual(kinds('farm', 'Autumn', 'storm'), []);
  assert.deepEqual(kinds('farm', 'Autumn', 'rain'), ['crow']);
  assert.deepEqual(kinds('beach', 'Spring', 'rain'), ['gull']);
  assert.deepEqual(kinds('forest', 'Summer', 'mist'), [], 'no hardy birds in the summer woods');
});

// Roadmap 92c (Nuno): birds pecked like they were on speed, and sat on top of ferns and other tall plants.
test('a bird pecks about once a second, not five times', async () => {
  const { PECK } = await import('../src/systems/atmosphere.js');
  let pecks = 0, last = null;   // roadmap 212: it bends between standing and the ground, so count the pecks themselves
  for (let t = 0; t < 10; t += 0.01) { const f = birdFrame({ mode: 'peck', peck: t, flee: false }); if (f === 2 && last !== 2) pecks++; last = f; }
  assert.ok(pecks <= Math.ceil(10 / PECK.every), `${pecks} pecks in 10 s`);
  assert.ok(pecks >= 5, 'it still pecks');
});
test('birds land on bare ground or low cover, never in a fern or tall grass', async () => {
  const { faunaNow, TALL_COVER } = await import('../src/systems/atmosphere.js');
  const { coverKind } = await import('../src/render/scenery.js');
  const { runUpdaters } = await import('../src/core/registry.js');
  const { today } = await import('../src/core/time.js');
  freshFarm();
  let seen = 0;
  for (const map of ['forest', 'wilds', 'island', 'mountain', 'mere']) for (const day of [3, 31, 59]) {
    Object.assign(G.S, { map, day, weather: 'sun', time: 600, x: -999, y: -999 });
    runUpdaters(0.01);
    for (const b of faunaNow().birds) {
      seen++;
      const k = coverKind(map, Math.floor(b.x / 16), Math.floor((b.y - 10) / 16), today().season);
      assert.ok(!TALL_COVER.has(k), `${b.sp} on ${map} day ${day} stands in ${k}`);
    }
  }
  assert.ok(seen > 30, `${seen} birds checked`);
});
test('a ground bird turns back instead of hopping onto lake water', async () => {
  const { faunaNow } = await import('../src/systems/atmosphere.js');
  const { runUpdaters } = await import('../src/core/registry.js');
  freshFarm();
  Object.assign(G.S, { map: 'mere', day: 31, weather: 'sun', time: 600, x: -999, y: -999 });
  runUpdaters(0.01);
  const grid = MAPS.mere.grid;
  let shore;
  for (let y = 0; y < grid.length && !shore; y++) for (let x = 0; x < grid[y].length && !shore; x++) {
    if (!['g', 'z'].includes(grid[y][x])) continue;
    const water = [[1, 0], [-1, 0]].find(([dx, dy]) => grid[y + dy]?.[x + dx] === 'O');
    if (water) shore = { x, y, water };
  }
  assert.ok(shore, 'mere has dry shoreline ground beside lake water');
  const bird = faunaNow().birds[0];
  assert.ok(bird, 'a bird spawned');
  bird.x = shore.x * 16 + 8;
  bird.y = shore.y * 16 + 10;
  bird.mode = 'hop';
  bird.t = 10;
  bird.left = shore.water[0] < 0;
  for (let i = 0; i < 30; i++) {
    runUpdaters(0.1);
    const tile = grid[Math.floor((bird.y - 10) / 16)]?.[Math.floor(bird.x / 16)];
    assert.notEqual(tile, 'O', 'bird stays on dry ground');
  }
});

// Roadmap 92d (Nuno: "birds just completely vanish in thin air when it gets dark"): wildlife comes and goes
// gradually. Birds fly off at dusk and when the weather turns; new ones fly in when it improves; insects fade.
async function onFarm(time, weather = 'sun', day = 31) {
  const { runUpdaters } = await import('../src/core/registry.js');
  freshFarm();
  Object.assign(G.S, { map: 'farm', day, weather, time, x: -999, y: -999 });
  runUpdaters(0.01);
  return runUpdaters;
}
test('at dusk the birds fly off one by one; none are cut from the sky', async () => {
  const { faunaNow, BIRD_DAY } = await import('../src/systems/atmosphere.js');
  const run = await onFarm(17 * 60);
  const n = faunaNow().birds.length;
  assert.ok(n > 0);
  const seen = new Set();
  G.S.time = BIRD_DAY.leave[0] - 1; run(0.05);
  for (let m = BIRD_DAY.leave[0]; m <= BIRD_DAY.leave[1]; m += 2) {
    G.S.time = m;
    for (let i = 0; i < 20; i++) { run(0.05); for (const b of faunaNow().birds) if (b.flee) seen.add(b); }
    for (const b of faunaNow().birds) if (!b.flee) assert.ok(b.leaveAt > m, 'only birds whose time has not come stay');
  }
  assert.equal(seen.size, n, 'every bird took off: none simply vanished');
  for (let i = 0; i < 200; i++) run(0.05);
  assert.equal(faunaNow().birds.length, 0, 'gone once they have flown off the map');
});
test('arriving after dusk there are no birds; arriving by day there are', async () => {
  const { faunaNow } = await import('../src/systems/atmosphere.js');
  await onFarm(20 * 60, 'sun', 32);
  assert.equal(faunaNow().birds.length, 0);
  await onFarm(9 * 60, 'sun', 33);
  assert.ok(faunaNow().birds.length > 0);
});
test('when rain comes, the songbirds fly off and the rest of the wildlife is not rebuilt', async () => {
  const { faunaNow } = await import('../src/systems/atmosphere.js');
  const run = await onFarm(10 * 60, 'sun', 59);   // autumn: sparrows, robins, crows
  const before = faunaNow(), ids = [...before.birds];
  G.S.weather = 'rain'; run(0.05);
  assert.equal(faunaNow(), before, 'the same wildlife, not a new set');
  for (const b of ids) assert.equal(b.flee, b.sp !== 'crow', `${b.sp}: ${b.sp === 'crow' ? 'stays' : 'flies off'}`);
});
test('when the sky clears, new birds fly in and land', async () => {
  const { faunaNow } = await import('../src/systems/atmosphere.js');
  const run = await onFarm(10 * 60, 'storm', 31);
  assert.equal(faunaNow().birds.length, 0, 'none in a storm');
  G.S.weather = 'sun'; run(0.05);
  const birds = faunaNow().birds;
  assert.ok(birds.length > 0 && birds.every((b) => b.land), 'they come flying in');
  for (let i = 0; i < 200; i++) run(0.05);
  assert.ok(faunaNow().birds.every((b) => !b.land && !b.flee), 'and settle on the ground');
});
test('butterflies fade out as evening comes instead of vanishing', async () => {
  const { faunaNow } = await import('../src/systems/atmosphere.js');
  const run = await onFarm(17 * 60 + 59, 'sun', 30);
  assert.equal(faunaNow().fade.bugs, 1);
  G.S.time = 18 * 60 + 1; run(0.5);
  const f = faunaNow().fade.bugs;
  assert.ok(f > 0 && f < 1, `half faded: ${f}`);
  run(2);
  assert.equal(faunaNow().fade.bugs, 0);
});
