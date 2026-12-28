// 343: a pit reads as a drop (render/pit.js), and the fish pond's fish keep to its round water (data/ponds.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pitSheet } from '../src/render/pit.js';
import { POND, pondFish, inPond, ROE_AT } from '../src/data/ponds.js';
import { CATA } from '../src/data/catacombs.js';
import { MAPS } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import '../src/systems/catacombs.js';

const STONE = { floor: ['#565146', '#676153', '#423e35'], wall: ['#1d1b18', '#37322b', '#443e34'] };
const light = (c) => (c ? parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) + parseInt(c.slice(5, 7), 16) : 0);
const paint = (rows, x, y) => {   // the 256 px of a tile; null: the floor under it shows
  const px = new Array(256).fill(null), at = (k) => (a, b) => rows[b]?.[a] === k;
  const g = { fillStyle: '', fillRect(a, b, w, h) { for (let j = b; j < b + h; j++) for (let i = a; i < a + w; i++) px[(j - y * 16) * 16 + i - x * 16] = g.fillStyle; } };
  pitSheet(g, x, y, at('#'), at('c'), STONE); return px;
};
const band = (px, a, b) => { const s = px.slice(a * 16, b * 16); return s.reduce((n, c) => n + light(c), 0) / s.length; };

test('under the floor on its far side a pit shows stone going down into the dark; under a crust, only the crust', () => {
  const deep = paint(['.....', '.###.', '.###.', '.###.', '.....'], 2, 1), thin = paint(['.ccc.', '.###.', '.###.', '.###.', '.....'], 2, 1);
  assert.ok(band(deep, 4, 8) > 90, 'the face catches the light'); assert.ok(band(deep, 4, 8) > band(deep, 13, 16) * 1.5, 'and fades downward');
  assert.ok(band(thin, 10, 16) < 45, 'nothing under a crust but the drop');
});

test('the middle of a pit is dark all through, with no floor left in it', () => {
  const px = paint(Array(7).fill('#######'), 3, 4);
  assert.ok(px.every((c) => c && light(c) < 60));
});

test("the pit's edge is broken, and never gives way at a seam between two of its tiles", () => {
  const rows = ['.....', '.###.', '.###.', '.###.', '.....'], left = paint(rows, 1, 2);
  const width = Array.from({ length: 16 }, (_, j) => left.slice(j * 16, j * 16 + 16).findIndex((c) => c && light(c) < 100));
  assert.ok(new Set(width).size > 1, 'not a ruled line');
  for (let j = 0; j < 16; j++) assert.ok(left[j * 16 + 15], 'whole where it runs on');
});

test('the gallery still has its pit and its cracked floor: only the drawing changed', () => {
  const [x0, y0, x1, y1] = CATA.gallery.end, g = MAPS.crypt.grid; let pit = 0, crust = 0;
  g.forEach((row) => row.forEach((t) => { if (t === TILE.pit) pit++; if (t === TILE.crumble) crust++; }));
  assert.ok(pit > 150 && crust > 50); assert.ok(g.slice(y0, y1 + 1).every((r) => r.slice(x0, x1 + 1).every((t) => t !== TILE.pit)));
});

test('however many fish live in the pond, each is inside its bank, and they do not lie on one another', () => {
  const inside = (x, y) => ((x - 23.5) / 18.6) ** 2 + ((y - 24.5) / 17.2) ** 2 <= 1.15;   // the water as painted, its corners squarer than an ellipse
  for (const n of [1, 2, ...POND.caps]) for (let t = 0; t < 7; t += 0.5) {
    const at = Array.from({ length: n }, (_, i) => pondFish(i, n, t));
    for (const [x, y] of at) for (const [a, b] of [[-5, 0], [5, 0], [0, -3], [0, 3]]) assert.ok(inside(x + a, y + b), `${n} fish: ${x},${y}`);
    at.forEach(([x, y], i) => at.slice(i + 1).forEach(([a, b]) => assert.ok(Math.hypot((x - a) / 11, (y - b) / 7) >= 0.6, `${n} fish: two at ${x},${y}`)));
  }
  assert.deepEqual(inPond(0, 0), [24, 27]); assert.ok(!inside(ROE_AT[0] + 4, ROE_AT[1] + 4), 'the roe is on the bank');
});

test('the pieces sheet no longer carries the flat pits', () => assert.ok(!/'pit\d\d'/.test(readFileSync(new URL('../src/data/sprites.js', import.meta.url), 'utf8'))));
