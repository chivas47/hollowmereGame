// Roadmap 87d: hits and defeats burst in what the creature is made of, so every kind needs a material, and the hit
// and defeat events carry the kind and colour the effects read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { on } from '../src/core/events.js';
import { MONSTERS } from '../src/data/monsters.js';
import { MATERIAL, MATERIALS } from '../src/data/animation.js';
import { stuff } from '../src/systems/animation.js';
import { slimes, spawnSlimes, hitMonster } from '../src/systems/monsters.js';
import { placePlayer } from '../src/systems/world.js';
import { freshFarm } from './setup.mjs';

test('419: every kind is made of a known material, the guardians too', () => {
  for (const k of Object.keys(MONSTERS)) assert.ok(MATERIALS[MATERIAL[k]], `${k} has a line in MATERIAL (data/animation.js)`);
  for (const [k, m] of Object.entries(MATERIALS)) assert.ok(m.cols === null || m.cols.length >= 2, `${k} has colours`);
  for (const k of Object.keys(MATERIAL)) assert.ok(MONSTERS[k], `${k} is a real kind`);
});

test('419: hide, shell and cloth fly off in the colours the creature is painted in; a slime in the colour it has on', () => {
  for (const k of Object.keys(MONSTERS).filter((x) => x !== 'slime' && !MATERIALS[MATERIAL[x]].cols)) {
    const { cols } = stuff(k, '#123456');
    assert.ok(cols.length >= 2 && !cols.includes('#123456') && cols.every((c) => /^#[0-9a-f]{6}$/.test(c)), `${k}: ${cols}`);
  }
  const hue = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [r, g, b] = hue(stuff('gloomhound').cols[0]); assert.ok(b > r && b > g, 'the gloom hound is violet');
  const p = hue(stuff('gourd').cols[0]); assert.ok(p[0] > p[1] * 1.5 && p[1] > p[2], 'the gourd is orange');
  assert.deepEqual(stuff('slime', '#7fcf6a').cols, ['#7fcf6a', '#ffffff', '#7fcf6a']);
});

test('a hit and a defeat say which kind and colour', () => {
  freshFarm();
  G.paused = false; placePlayer('farm', 6, 9, 'right');
  spawnSlimes('farm', 1); slimes.length = 1;
  const m = Object.assign(slimes[0], { kind: 'skeleton', color: '#e8e0d0', hp: 10 });
  const seen = [];
  on('monster:hit', (e) => seen.push(['hit', e.kind, e.color]));
  on('monster:slain', (e) => seen.push(['slain', e.kind, e.color]));
  hitMonster(m, 3); hitMonster(m, 20);
  assert.deepEqual(seen.filter(([, k]) => k === 'skeleton'), [['hit', 'skeleton', '#e8e0d0'], ['hit', 'skeleton', '#e8e0d0'], ['slain', 'skeleton', '#e8e0d0']]);
});
