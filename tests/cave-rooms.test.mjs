// Roadmap 191: the cramped bands have room in them (data/hollow.js, sunken.js, climbs.js sizes; systems/hollowGen.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { MAPS } from '../src/data/maps.js';
import { ROCKS } from '../src/data/minerals.js';
import { enterMine } from '../src/systems/mine.js';
import { distances, isOpen } from '../src/systems/hollowGen.js';
import '../src/systems/player.js';
import '../src/systems/treasure.js';
import { freshFarm } from './setup.mjs';

// The side of the largest open square on a floor (rocks count: you can clear them), and how many rocks it has.
function measure(g) {
  const d = distances(g, 2, 1), sq = g.map((r) => r.map(() => 0));
  let side = 0, rocks = 0;
  g.forEach((row, y) => row.forEach((t, x) => {
    if (ROCKS[t]) rocks++;
    if (isOpen(t) && d[y][x] >= 0) side = Math.max(side, sq[y][x] = 1 + Math.min(sq[y - 1]?.[x] || 0, sq[y][x - 1] || 0, sq[y - 1]?.[x - 1] || 0));
  }));
  return { side, rocks };
}

test('each widened band has a great chamber on an average floor, and about the rocks it had when it was cramped', () => {
  freshFarm();
  // zone, floor, side an average floor must reach, rocks a floor before 191
  for (const [zone, f, side, was] of [['hollow', 3, 8.3, 53], ['hollow', 23, 6.6, 76], ['hollow', 43, 9.5, 56], ['hollow', 63, 6.8, 97], ['hollow', 103, 6.2, 76], ['vent', 7, 7.5, 144], ['cavern', 33, 6.2, 54]]) {
    const n = 40, sum = { side: 0, rocks: 0 };
    for (let day = 1; day <= n; day++) { G.S.day = day; enterMine(f, zone, 'plain'); const m = measure(MAPS.mine.grid); sum.side += m.side / n; sum.rocks += m.rocks / n; }
    assert.ok(sum.side >= side, `${zone} ${f}: ${sum.side.toFixed(1)} across`);
    assert.ok(Math.abs(sum.rocks / was - 1) < 0.2, `${zone} ${f}: ${sum.rocks.toFixed(0)} rocks, was ${was}`);
  }
});
