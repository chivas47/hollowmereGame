// Every weapon has its own picture on assets/sprites/weapons.png (tools/sprites/weapons.py), in WEAPONS_SHEET order.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WEAPONS } from '../src/data/weapons.js';
import { WEAPONS_SHEET, HELD_SHEET } from '../src/data/sprites.js';
import { turnFlat, tipOf, HELD_C, HELD_SIZE } from '../src/render/heldArt.js';
import { heldBehind } from '../src/render/animation.js';

test('every weapon has a picture, and only weapons do', () => {
  assert.deepEqual([...WEAPONS_SHEET.order].sort(), Object.keys(WEAPONS).sort());
});

test('weapons.png holds a 16 px frame per weapon and tier', () => {
  const png = readFileSync(new URL('../assets/sprites/weapons.png', import.meta.url));
  assert.equal(png.readUInt32BE(16), WEAPONS_SHEET.size * WEAPONS_SHEET.order.length);
  assert.equal(png.readUInt32BE(20), WEAPONS_SHEET.size * WEAPONS_SHEET.tiers, 'a row per tier');
});

test('a row for every temper tier, plus the weapon as forged', async () => {
  const { WEAPON_TIERS } = await import('../src/data/guild.js');
  assert.equal(WEAPONS_SHEET.tiers, WEAPON_TIERS.length + 1);
});

// 187: weapons in the hand (render/heldArt.js), turned from the flat drawings on weapons-held.png.
test('weapons-held.png holds a flat drawing per weapon and tier', () => {
  const png = readFileSync(new URL('../assets/sprites/weapons-held.png', import.meta.url));
  assert.equal(png.readUInt32BE(16), HELD_SHEET.w * WEAPONS_SHEET.tiers);
  assert.equal(png.readUInt32BE(20), HELD_SHEET.h * WEAPONS_SHEET.order.length);
});

test('a weapon turns about the hand, points the way asked and shortens with its length', () => {
  const { w, h, hand: [hx, hy] } = HELD_SHEET, px = new Uint8ClampedArray(w * h * 4);
  for (let x = hx; x <= hx + 20; x++) for (let y = hy - 1; y <= hy + 1; y++) px.set([200, 200, 200, 255], (y * w + x) * 4);
  assert.equal(tipOf(px), 20);
  const far = (deg, len) => {   // the blade's furthest pixel from the hand each way: [left, right, up, down]
    const out = turnFlat(px, deg * Math.PI / 180, len), b = [0, 0, 0, 0];
    for (let y = 0; y < HELD_SIZE; y++) for (let x = 0; x < HELD_SIZE; x++) {
      if (out[(y * HELD_SIZE + x) * 4] !== 200) continue;
      const dx = x - HELD_C, dy = y - HELD_C;
      b[0] = Math.max(b[0], -dx); b[1] = Math.max(b[1], dx); b[2] = Math.max(b[2], -dy); b[3] = Math.max(b[3], dy);
    }
    return b;
  };
  assert.deepEqual(far(0, 1), [0, 20, 1, 1]);
  assert.deepEqual(far(90, 1), [1, 1, 0, 20]);
  assert.deepEqual(far(180, 1), [20, 0, 1, 1]);
  assert.deepEqual(far(0, 0.5), [0, 10, 1, 1]);
  assert.equal(far(0, -0.5)[0], 10, 'a negative length points the other way (a chop raised behind)');
});

test('a weapon raised or swept behind the farmer is drawn behind them', () => {
  const at = (o, t) => heldBehind({ kind: 'sword', dur: 1, strike: 0.3, from: -115, to: 85, t, ...o });
  assert.equal(at({ dir: 'right', sweep: true }, 0), true, 'winding up past the face');
  assert.equal(at({ dir: 'right', sweep: true }, 1), false);
  assert.equal(at({ dir: 'up', sweep: true }, 0.6), true);
  const chop = { chop: true, from: -12, to: 8 };
  assert.equal(at({ dir: 'down', ...chop }, 0), true);
  assert.equal(at({ dir: 'down', ...chop }, 1), false);
  assert.equal(at({ dir: 'up', ...chop }, 0), false, 'over your back, which we see');
  assert.equal(heldBehind({ kind: 'hoe', dir: 'right', t: 0, dur: 1 }), false, 'tools as before');
});
