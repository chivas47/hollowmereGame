// 198: one listener that throws does not stop the rest, and its error is still seen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { on, onAny, emit } from '../src/core/events.js';
import { addEntities, collectEntities, drawEntities } from '../src/core/registry.js';

test('every listener hears an event even when one throws, and the error is thrown once on its own', () => {
  const later = [], real = globalThis.queueMicrotask, heard = [];
  globalThis.queueMicrotask = (fn) => later.push(fn);
  try {
    on('test:slip', () => { throw new Error('boom'); });
    on('test:slip', (n) => heard.push(n));
    onAny((event, n) => { if (event === 'test:slip') heard.push(`any ${n}`); });
    emit('test:slip', 1); emit('test:slip', 2);
  } finally { globalThis.queueMicrotask = real; }
  assert.deepEqual(heard, [1, 'any 1', 2, 'any 2']);
  assert.equal(later.length, 1, 'reported once');
  assert.throws(later[0], /boom/);
});

test('one thing that cannot be drawn does not stop the others', () => {
  const err = console.error, said = [], drawn = [];
  console.error = (...a) => said.push(a);
  const c = { globalAlpha: 1, at: 0, getTransform() { return this.at; }, setTransform(t) { this.at = t; } };
  try {
    addEntities(() => { throw new Error('no list'); });
    addEntities(() => [{ y: 1, draw(g) { g.at = 9; g.globalAlpha = 0.2; throw new Error('no art'); } }, { y: 2, draw(g) { drawn.push([g.at, g.globalAlpha]); } }]);
    for (let i = 0; i < 2; i++) drawEntities(c, collectEntities());
  } finally { console.error = err; }
  assert.deepEqual(drawn, [[0, 1], [0, 1]]);
  assert.equal(said.length, 2, 'each reported once');
});
