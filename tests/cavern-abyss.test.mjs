// Roadmap 122i: the Abyss (Sunken Cavern 41 and below): each floor borrows a band above, and from its first floor adds a
// second mechanic it does not already have (tremors or sinking sand); the whole Cavern's creatures live there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { MAPS } from '../src/data/maps.js';
import { CAVERN_BANDS, SAND } from '../src/data/sunken.js';
import { deepIn } from '../src/data/bands.js';
import { BANDS, deepFloor } from '../src/data/hollow.js';
import { rng } from '../src/render/pixel.js';
import { MINE, enterMine } from '../src/systems/mine.js';
import { distances, isOpen } from '../src/systems/hollowGen.js';
import '../src/systems/floors.js';
import { freshFarm } from './setup.mjs';

const go = (day = 3) => { freshFarm(); G.S.day = day; G.S.cutscenes.cavern = 1; };
const ABYSS = CAVERN_BANDS[CAVERN_BANDS.length - 1];

test('every Abyss floor borrows one of the four bands, adds a second mechanic it lacks, and cuts nothing off', () => {
  const seen = { bands: new Set(), overlays: new Set() };
  for (let day = 1; day <= 30; day++) for (const f of [41, 47, 58, 90]) {
    go(day); enterMine(f, 'cavern', 'plain');
    assert.equal(MINE.band, 'abyss');
    assert.ok(ABYSS.borrow.includes(MINE.borrowed), MINE.borrowed);
    assert.ok(MINE.overlay, `floor ${f} day ${day}: two mechanics from floor 41`);
    const from = CAVERN_BANDS.find((b) => b.id === MINE.borrowed);
    assert.ok(!from[MINE.overlay], `${MINE.overlay} not over ${MINE.borrowed}, which has it already`);
    if (MINE.overlay === 'tremor') assert.ok(MINE.tremor, 'tremors');
    if (MINE.overlay === 'sand') assert.ok(MAPS.mine.grid.flat().includes(SAND), 'sinking sand');
    assert.equal(MAPS.mine.name, `The Abyss, floor ${f}`);
    const g = MAPS.mine.grid, d = distances(g, 2, 1), tombs = MINE.features?.tombs || [];
    const inTomb = (x, y) => tombs.some((t) => t.cells.some(([a, b]) => a === x && b === y));
    g.forEach((row, y) => row.forEach((t, x) => assert.ok(!isOpen(t) || d[y][x] >= 0 || inTomb(x, y), `floor ${f} day ${day}: (${x}, ${y}) cut off`)));
    seen.bands.add(MINE.borrowed); seen.overlays.add(MINE.overlay);
  }
  assert.equal(seen.bands.size, 4, 'all four bands turn up'); assert.equal(seen.overlays.size, 2, 'both overlays turn up');
});

test('an Abyss floor is the same floor on the same day, and has no camp or guardian', () => {
  go(5); enterMine(52, 'cavern', 'plain'); const a = MAPS.mine.grid.map((r) => r.join('')).join('\n'), b0 = MINE.borrowed;
  go(5); enterMine(52, 'cavern', 'plain');
  assert.equal(MAPS.mine.grid.map((r) => r.join('')).join('\n'), a); assert.equal(MINE.borrowed, b0);
  for (const f of [50, 60, 70, 80]) { go(); enterMine(f, 'cavern'); assert.equal(MINE.special, null, `floor ${f}`); }
});

test('the Hollow\'s Deep borrows by the same shared rule, unchanged', () => {
  for (let i = 0; i < 200; i++) {
    const f = 121 + (i % 60);
    assert.deepEqual(deepFloor(f, rng(i + 1)), deepIn(BANDS, f, rng(i + 1)));
  }
  const crypts = deepIn(BANDS, 150, () => 0.5);
  assert.ok(!(crypts.band.dark && crypts.overlay === 'dark') && !(crypts.band.ice && crypts.overlay === 'ice'));
});
