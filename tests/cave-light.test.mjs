// Roadmap 164: what glows in a cave lights it (data/caveMood.js LIGHTS, lightsIn; data/lighting.js flicker).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIGHTS, lightsIn, decorAt, CAVE_MOOD } from '../src/data/caveMood.js';
import { flicker } from '../src/data/lighting.js';
import { CRYPT, LAVA } from '../src/data/hollow.js';

test('lava lights every other tile, at the tile middle', () => {
  const L = lightsIn(['~~~~', '~~~~'], null);
  assert.equal(L.length, 4);
  for (const l of L) assert.equal(((l.x - 8) / 16 + (l.y - 8) / 16) % 2, 0);
  assert.ok(LIGHTS.tiles[LAVA.tile]);
});

test('a floor light sits where its litter is drawn, and a hanging wins under a wall', () => {
  for (const look of Object.keys(CAVE_MOOD)) {
    const W = 40, H = 30, grid = Array.from({ length: H }, (_, y) => (y % 5 === 0 ? 'X' : 'f').repeat(W));
    for (const l of lightsIn(grid, look)) {
      const x = (l.x - 8) / 16, y = Math.floor(l.y / 16);
      const hang = grid[y - 1]?.[x] === 'X' ? decorAt(look, x, y, 'hang') : null;
      const what = hang ?? decorAt(look, x, y, 'decor');
      assert.ok(LIGHTS.hang[what] || LIGHTS.decor[what], `${look} ${x},${y}: ${what} gives no light`);
      if (hang) assert.ok(LIGHTS.hang[hang], `${look}: a hanging that gives no light hides the litter's`);
    }
  }
});

test('the glowing bands have lights; a lit brazier lifts none of the Crypts\' dark', () => {
  const grid = Array.from({ length: 30 }, (_, y) => (y % 4 === 0 ? 'X' : 'f').repeat(40));
  for (const look of ['magma', 'crystal', 'veins', 'crypt', 'slag']) assert.ok(lightsIn(grid, look).length > 0, look);
  assert.equal(LIGHTS.tiles[CRYPT.lit].cut, 0);
  assert.equal(LIGHTS.tiles[CRYPT.brazier], undefined);   // a cold brazier gives no light
});

test('a light flickers between 1 - flick and 1', () => {
  const L = { ...LIGHTS.decor.candle, ph: 1.3 };
  for (let t = 0; t < 20; t += 0.07) { const k = flicker(L, t); assert.ok(k <= 1 && k >= 1 - L.flick - 1e-9, `${t}: ${k}`); }
});

test('roadmap 168: the Rootways, the flooded caves, the Frost Halls and the Drifts have lights of their own, faint and sparse', () => {
  const grid = Array.from({ length: 30 }, (_, y) => (y % 4 === 0 ? 'X' : 'f').repeat(40));
  for (const look of ['root', 'flooded', 'sand', 'necropolis']) assert.ok(lightsIn(grid, look).length > 0, look);
  const water = Array.from({ length: 20 }, () => 'ȶ'.repeat(30)), ice = Array.from({ length: 20 }, () => 'ɠ'.repeat(30));
  for (const [g, L] of [[water, LIGHTS.tiles['ȶ']], [ice, LIGHTS.tiles['ɠ']]]) {
    const n = lightsIn(g, 'frost').length / 600;
    assert.ok(n > L.share * 0.5 && n < L.share * 1.6, `about ${L.share} of the tiles light (${n.toFixed(2)})`);
    assert.ok(L.a < LIGHTS.tiles['~'].a && L.cut < LIGHTS.tiles['~'].cut, 'fainter than lava');
  }
  assert.ok(LIGHTS.decor.sunshaft.beam);
});
