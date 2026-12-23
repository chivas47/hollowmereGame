// 226: the goods train's pictures: whole, each its own, and standing on the rail.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CARS, LONG, RAIL, carPicture, wheelPicture } from '../src/render/trainArt.js';

test('every car has a picture of its own, in and out of the snow', () => {
  const seen = new Set();
  for (const car of CARS) for (const snow of [false, true]) {
    const b = carPicture(car, snow), key = b.px.join();
    assert.ok(b.px.filter(Boolean).length > 300, car.id);
    assert.ok(b.px.every((c) => c === null || /^#[0-9a-f]{6}$/.test(c)), car.id);
    assert.ok(!seen.has(key), car.id); seen.add(key);
  }
});

test('an engine leads, a guard\'s van follows, and wheels fit under each', () => {
  assert.equal(CARS[0].id, 'engine'); assert.equal(CARS.at(-1).id, 'guard');
  assert.equal(LONG, CARS.reduce((n, c) => n + c.w, 0));
  for (const c of CARS) {
    for (const [x, rad] of c.wheels) assert.ok(x - rad >= 0 && x + rad < c.w, c.id);
    const b = carPicture(c);
    for (let x = 0; x < b.w; x++) for (let y = RAIL; y < b.h; y++) assert.equal(b.at(x, y), null, `${c.id} below the rail at ${x},${y}`);
  }
  assert.notEqual(wheelPicture(6, 0).px.join(), wheelPicture(6, 2).px.join());   // it turns
});
