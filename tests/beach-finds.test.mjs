// Roadmap 211: what the sea leaves on the bay: the tide line's shells on its far shore, the rock pool's one catch a
// day, and the shell tide's three mornings, whose rare shell nothing else asks for, brings or jars.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { runInteractions } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { FORAGE } from '../src/data/forage.js';
import { TIDE, ROCKPOOL } from '../src/data/beach.js';
import { SHELL_TIDE, shellTideOn } from '../src/data/traditions.js';
import { MACHINES } from '../src/data/crafting.js';
import { ITEMS } from '../src/data/items.js';
import { VIGNETTES } from '../src/data/vignettes.js';
import { AREAS, spawnAreaForage } from '../src/systems/areas.js';
import { dateParts } from '../src/core/time.js';
import '../src/systems/vignettes.js';
import { freshFarm } from './setup.mjs';

const morning = (day) => { freshFarm(); G.S.day = day; emit('game:loaded'); spawnAreaForage(); return G.S.areaForage.beach; };
const dayOf = (season, d) => { for (let i = 1; i <= 112; i++) { const p = dateParts(i); if (p.season === season && p.d === d) return i; } throw new Error('no such day'); };

test('an ordinary morning: the ordinary finds, two along the far shore, one in the pool, each on a tile of its own', () => {
  for (let day = 1; day <= 60; day++) {
    if (shellTideOn(dateParts(day))) continue;
    const list = morning(day), tide = list.filter((f) => FORAGE[f.type].tide), pool = list.filter((f) => f.pool);
    assert.equal(list.length, AREAS.beach.perDay + TIDE.perDay + 1);
    assert.equal(new Set(list.map((f) => `${f.x},${f.y}`)).size, list.length);
    assert.equal(tide.length, TIDE.perDay);
    assert.ok(tide.every((f) => f.x >= TIDE.from));
    assert.ok(list.every((f) => f.pool || MAPS.beach.grid[f.y][f.x] === 'z'));
    assert.equal(pool.length, 1); assert.ok(ROCKPOOL.catch.includes(pool[0].type));
    assert.ok(!list.some((f) => f.type === SHELL_TIDE.rare));
  }
});

test('the pool gives its catch once, from either side, then only its words', () => {
  const sight = VIGNETTES.beach.find((v) => v.art === 'rockpool');
  assert.deepEqual([ROCKPOOL.x, ROCKPOOL.y, ROCKPOOL.w], [sight.x, sight.y, sight.w]);
  for (const tx of [ROCKPOOL.x, ROCKPOOL.x + 1]) {
    const got = morning(3).find((f) => f.pool).type, had = G.S.bag[got] || 0, use = () => runInteractions({ tx, ty: ROCKPOOL.y, tile: MAPS.beach.grid[ROCKPOOL.y][tx], mapId: 'beach' });
    use(); const after = G.S.bag[got];
    assert.ok(after > had); assert.ok(!G.S.areaForage.beach.some((f) => f.pool));
    use(); assert.equal(G.S.bag[got], after);
  }
});

test('the shell tide: three mornings of more shells, one of them rare', () => {
  const [a, b] = SHELL_TIDE.days;
  for (let d = a - 1; d <= b + 1; d++) {
    const list = morning(dayOf('Summer', d)), on = d >= a && d <= b;
    assert.equal(list.length, AREAS.beach.perDay + TIDE.perDay + 1 + (on ? SHELL_TIDE.more + 1 : 0), `Summer ${d}`);
    assert.equal(list.filter((f) => f.type === SHELL_TIDE.rare).length, on ? 1 : 0);
  }
});

test('the rare shell has no season for requests, pets or the farm wood to draw on, and is not jarred', () => {
  const k = SHELL_TIDE.rare;
  assert.equal(FORAGE[k].season, null);
  assert.ok(!MACHINES.crock.accepts(k)); assert.equal(ITEMS[`jar_${k}`], undefined);
  assert.ok(MACHINES.crock.accepts('clam')); assert.ok(ITEMS.jar_clam);
});
