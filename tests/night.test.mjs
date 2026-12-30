// The night with every system of the game listening, as in play: one that throws would stop the
// night before the farm is saved. Systems tested alone never hear each other's events.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { G } from '../src/core/game.js';
import { emit, on } from '../src/core/events.js';
import { newState, merge, restoreMorning } from '../src/core/state.js';

for (const f of readdirSync(new URL('../src/systems/', import.meta.url)).filter((n) => n.endsWith('.js')).sort()) await import(`../src/systems/${f}`);
const { sleep } = await import('../src/systems/days.js');

let reports = 0;
on('day:report', () => { reports++; });
const old = () => merge(JSON.parse(readFileSync(new URL('saves/v117.json', import.meta.url))));

for (const [what, farm, how] of [['a new farm', newState, [false]], ['an old farm', old, [false]], ['a farmer who gave out', old, [true]], ['a night awake', old, [false, { awake: true }]]]) {
  test(`the night ends, reports and saves: ${what}`, () => {
    const m = new Map();
    globalThis.localStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
    G.S = farm(); emit('game:reset'); emit('game:loaded');
    const day = G.S.day; reports = 0;
    for (let i = 1; i <= 3; i++) {
      sleep(...how);
      assert.equal(G.S.day, day + i);
      assert.equal(reports, i);
      assert.equal(restoreMorning().day, day + i);
    }
    delete globalThis.localStorage;
  });
}

test('a night is one change to the HUD and the journal before it is saved, not a dozen', () => {   // 369
  const m = new Map(), told = [];
  globalThis.localStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  G.S = old(); emit('game:reset'); emit('game:loaded');
  const day = G.S.day, was = m.size;
  let on1 = true;
  on('state:changed', () => { if (on1) told.push([G.S.day, m.size > was]); });
  sleep(false); on1 = false;
  delete globalThis.localStorage;
  assert.ok(told.length <= 3, `${told.length} times`);
  assert.deepEqual(told[0], [day + 1, false], 'the new day, and before the save, so what the journal notes is saved with it');
});
