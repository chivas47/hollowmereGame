// Roadmap 123d: the Smoke Peak's Smoke Crown: fumaroles, banks of smoke that drift and blind you inside them, the
// smoke-lost floor, and the climbs' music by band.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { runUpdaters } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { PEAK_BANDS, FUMAROLE } from '../src/data/climbs.js';
import { FLOORS, offered } from '../src/data/floors.js';
import { zoneOf } from '../src/data/zones.js';
import { SAND } from '../src/data/sunken.js';
import { MINE, enterMine } from '../src/systems/mine.js';
import { slimes } from '../src/systems/monsters.js';
import { distances, isOpen } from '../src/systems/hollowGen.js';
import { fumaroles, banks, inSmoke } from '../src/systems/smoke.js';
import '../src/systems/floors.js';
import { freshFarm } from './setup.mjs';

const go = (day = 3) => { freshFarm(); G.hurtT = 0; G.S.day = day; G.S.cutscenes.peak = 1; G.S.nuts.peak = true; G.paused = false; G.cut = null; G.dialog = { you: false, p2: false }; };
const tick = (secs) => { for (let t = 0; t < secs; t += 0.05) runUpdaters(0.05); };
const CROWN = PEAK_BANDS.find((b) => b.id === 'crown');

test('every Smoke Crown floor: broken ground, fumaroles that cut nothing off, banks of smoke; no sand', () => {
  for (let day = 1; day <= 20; day++) for (const f of [6, 7, 8, 9]) {
    go(day); enterMine(f, 'peak', 'plain');
    assert.equal(MINE.band, 'crown'); assert.ok(MINE.smoke);
    const g = MAPS.mine.grid, d = distances(g, 2, 1);
    assert.ok(!g.flat().includes(SAND), 'no sand');
    assert.ok(fumaroles().length >= 1 && fumaroles().length <= CROWN.smoke.fumaroles[1], `floor ${f} day ${day}: fumaroles`);
    for (const [x, y] of fumaroles()) assert.equal(g[y][x], FUMAROLE);
    assert.ok(banks().length >= CROWN.smoke.banks[0]);
    g.forEach((row, y) => row.forEach((t, x) => assert.ok(!isOpen(t) || d[y][x] >= 0, `floor ${f} day ${day}: (${x}, ${y}) cut off`)));
    for (const m of slimes) assert.ok(CROWN.kinds.includes(m.kind), m.kind);
  }
});

test('banks of smoke drift with the wind, rise again from a fumarole when they leave, and you are inside one or not', () => {
  go(); enterMine(7, 'peak', 'plain'); slimes.length = 0;
  const b = banks()[0], x0 = b.x, y0 = b.y;
  tick(2);
  assert.ok(Math.hypot(b.x - x0, b.y - y0) > 10 || banks()[0] !== b, 'it drifts');
  const n = banks().length;
  for (const k of banks()) { k.x = -9999; }
  tick(0.1);
  assert.equal(banks().length, n, 'as many banks as before');
  const near = fumaroles().map(([x, y]) => [x * 16 + 8, y * 16 + 8]);
  assert.ok(banks().every((k) => near.some(([x, y]) => Math.hypot(k.x - x, k.y - y) < 40)), 'risen again from the fumaroles');
  const k = banks()[0];
  assert.ok(inSmoke(k.x, k.y) && !inSmoke(-500, -500));
});

test('a smoke-lost floor: more and bigger banks, the ladders far across with a chest', () => {
  for (let day = 1; day <= 6; day++) {
    go(day); enterMine(8, 'peak', 'smoke');
    assert.equal(MINE.type, 'smoke'); assert.equal(MINE.ladder, null);
    assert.ok(MINE.exits.length >= 1 && Object.keys(MINE.chests).length >= 1);
    assert.ok(banks().length >= FLOORS.smoke.smoke.banks[0], `day ${day}: ${banks().length} banks`);
  }
  const where = (f) => ({ zone: 'peak', band: zoneOf('peak').bands.of(f).id });
  assert.ok(offered(7, where(7)).includes('smoke') && !offered(3, where(3)).includes('smoke'));
});
