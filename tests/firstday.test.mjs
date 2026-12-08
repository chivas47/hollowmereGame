// Roadmap 136c: the first day, measured. tools/firstday.mjs plays new farms as a new farmer who does what the screen
// points at, walking real paths on the real clock. These are the targets, from Stardew Valley's first days scaled to
// ours: a new player's 15 parsnips are in by about 8:00; the general store opens at 9:00 and most new players shop
// that first morning; parsnips (4 days) sown on day one are shipped on day five and paid for the next morning; and the
// first day spends some of the 270 energy without running out (planting 15 parsnips and clearing round them takes
// some 60 to 100).
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { firstDays } from '../tools/firstday.mjs';

// runs: the curious new farmer, who walks on to town on the first morning as Stardew's do. strict: one who goes only
// where the screen points; they first reach town on day 6, when its corner goal opens (a known issue for Nuno: see
// docs/GAME_DESIGN.md), so the town and energy targets hold for the curious farmer only.
const runs = [], strict = [];
before(async () => { for (const seed of [1, 2, 3]) { runs.push(await firstDays({ days: 6, seed })); strict.push(await firstDays({ days: 6, seed, strict: true })); } });
const each = (fn) => [...runs, ...strict].forEach((r, i) => fn(r, `${i < runs.length ? 'curious' : 'strict'} farm ${(i % runs.length) + 1}`));
const curious = (fn) => runs.forEach((r, i) => fn(r, `curious farm ${i + 1}`));

test('the guided field is planted and watered by 8:00, and the guide never leaves the farmer stuck', () => each((r, f) => {
  assert.equal(r.stuck, undefined, `${f}: ${r.stuck}`);
  assert.ok(r.fieldAt <= 8 * 60, `${f}: field done at ${r.fieldAt}`);
}));

test('a hello on the first morning', () => each((r, f) => assert.equal(r.helloAt?.day, 1, f)));

test('the town on the first morning, and the first thing bought at Fenn\'s before noon', () => curious((r, f) => {
  assert.ok(r.inTown <= 9 * 60, `${f}: in town at ${r.inTown}`);
  assert.equal(r.boughtAt?.day, 1, `${f}: bought on day ${r.boughtAt?.day}`);
  assert.ok(r.boughtAt.time <= 12 * 60, `${f}: bought at ${r.boughtAt.time}`);
}));

test('the first crop is shipped by day five and paid for by the morning of day six', () => each((r, f) => {
  assert.ok(r.firstShip && r.firstShip.day <= 5, `${f}: shipped on day ${r.firstShip?.day}`);
  assert.ok(r.firstPay && r.firstPay.day <= 6, `${f}: paid on day ${r.firstPay?.day}`);
}));

test('day one spends energy but is not cut short by it: 40% to 85% left', () => curious((r, f) => {
  const left = r.energyDay1 / r.startEnergy;
  assert.ok(left >= 0.4 && left <= 0.85, `${f}: ${r.energyDay1} of ${r.startEnergy}`);
}));
