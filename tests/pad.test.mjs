// The controller's pure parts: the stick's dead zone and moving between menu buttons.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stickDirs, nextInDirection } from '../src/core/pad.js';
import { PAD_BUTTONS } from '../src/data/gamepad.js';
import { CONTROLS } from '../src/data/controls.js';

test('a stick inside the dead zone points nowhere; past it, the way it leans', () => {
  assert.deepEqual(stickDirs(0.2, -0.3, 0.4), { left: false, right: false, up: false, down: false });
  assert.deepEqual(stickDirs(0.9, -0.5, 0.4), { left: false, right: true, up: true, down: false });
});

// Three buttons in a row and one below the middle one.
const grid = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 0 }, { x: 100, y: 60 }];

test('menu focus moves to the nearest button that way', () => {
  const from = grid[1], others = [grid[0], grid[2], grid[3]];
  assert.equal(nextInDirection(from, others, 'left'), 0);
  assert.equal(nextInDirection(from, others, 'right'), 1);
  assert.equal(nextInDirection(from, others, 'down'), 2);
  assert.equal(nextInDirection(from, others, 'up'), -1);   // nothing above
});

test('straight ahead wins over a nearer button off to the side', () => {
  assert.equal(nextInDirection(grid[3], [grid[0], grid[1]], 'up'), 1);
});

test('every pad button is a game action or one of the pad\'s own', () => {
  const ids = new Set([...CONTROLS.map((c) => c.id), 'back', 'menu', 'prev', 'next']);
  for (const a of Object.values(PAD_BUTTONS)) assert.ok(ids.has(a), a);
});

// v400: boxes: what lines up across the way you move comes first (the equipment screen's columns, a tab row above).
test('with boxes, a button in the beam beats a nearer one only up and to the side', () => {
  const chest = { x: 40, y: 200, w: 64, h: 64 }, ring = { x: 440, y: 200, w: 64, h: 64 }, tab = { x: 120, y: 20, w: 80, h: 40 };
  assert.equal(nextInDirection(chest, [tab, ring], 'right'), 1, 'the ring across, not the tab');
  assert.equal(nextInDirection(chest, [tab], 'right'), 0, 'with nothing in the beam, the nearest that way');
  assert.equal(nextInDirection({ x: 40, y: 270, w: 64, h: 64 }, [chest, tab], 'up'), 0, 'up a column: the slot above');
  const cell = { x: 130, y: 420, w: 44, h: 44 }, hand = { x: 40, y: 330, w: 64, h: 64 }, farTab = { x: 140, y: 20, w: 80, h: 40 };
  assert.equal(nextInDirection(cell, [farTab, hand], 'up'), 1, 'just up and across beats a far tab in line');
});

test('180k: the stick pushed all the way runs, a diagonal too; a lean only walks', async () => {
  const { stickRun } = await import('../src/core/pad.js');
  const { PAD } = await import('../src/data/gamepad.js');
  assert.ok(PAD.run > PAD.dead && PAD.run <= 1);
  assert.equal(stickRun(0.5, 0, PAD.run), false);
  assert.equal(stickRun(1, 0, PAD.run), true);
  assert.equal(stickRun(0.7, -0.7, PAD.run), true);   // a full diagonal, each axis only 0.7
  assert.ok(!Object.values(PAD_BUTTONS).includes('run'), 'no button moved for it');
});

test('207: a thumb on the d-pad walks the way it lies from the centre, two ways in a corner, none in the middle', async () => {
  const { thumbDirs } = await import('../src/core/pad.js');
  assert.deepEqual(thumbDirs(0, -50, 12), ['up']);
  assert.deepEqual(thumbDirs(50, 10, 12), ['right'], 'a little off straight is still straight');
  assert.deepEqual(thumbDirs(40, -40, 12), ['up', 'right']);
  assert.deepEqual(thumbDirs(-40, 40, 12), ['down', 'left']);
  assert.deepEqual(thumbDirs(5, 5, 12), []);
});
