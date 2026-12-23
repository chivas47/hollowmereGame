// 233: the sea's shore bends, but what shows as water stays true to the tiles you walk, fish and stand on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../src/data/maps.js';
import { isSea, seaShape, seaRuns } from '../src/render/sea.js';

const T = 16, WITH = Object.keys(MAPS).filter((id) => MAPS[id].sea);

test('every tile of the beach and the island is sea or land at its middle, as the rules have it', () => {
  assert.deepEqual(WITH.sort(), ['beach', 'island']);
  for (const id of WITH) { const s = seaShape(id); MAPS[id].grid.forEach((row, y) => [...row].forEach((t, x) => assert.equal(s.land[(y * T + 8) * s.w + x * T + 8] > 0, isSea(id, x, y), `${id} ${x},${y} ${t}`))); }
});

test('the shore has no tile-long straight steps where it bends', () => {
  const s = seaShape('beach'), top = (x) => { for (let y = 0; y < s.h; y++) if (s.land[y * s.w + x] > 0) return y; return s.h; };
  for (let x = 21 * T; x < 32 * T; x++) assert.ok(Math.abs(top(x + 1) - top(x)) <= 4, `a step at ${x}: ${top(x)} to ${top(x + 1)}`);
});

test('ripples and surf stay on open water, off the pier and the boat', () => {
  for (const id of WITH) for (const [x, y, n] of seaRuns(id, 1.5, Infinity, true)) for (const px of [x, x + n - 1]) assert.ok(seaShape(id).land[y * seaShape(id).w + px] > 1 && !['Ɓ', 'Ƃ', '4'].includes(MAPS[id].grid[(y / T) | 0][(px / T) | 0]));
});

test("Brackenwood's river runs off the map at both ends", () => {
  const g = MAPS.forest.grid;
  for (const y of [8, 9]) assert.ok(g[y][0] === 'O' && g[y][g[y].length - 1] === 'O');
});
