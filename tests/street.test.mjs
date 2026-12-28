// Roadmap 354: the street furniture: garden beds planted by season, lamps, the Saturday stall, the washing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/systems/layouts.js';
import { T } from '../src/core/constants.js';
import { STALLS } from '../src/data/stalls.js';
import { CLOTHESLINES, NIGHT_LIGHTS } from '../src/data/atmosphere.js';
import { bedsOn } from '../src/systems/street.js';
import { bedBrush, bedsOf, rowsOf, GROWS, TALL, lampBrush, LAMP, glowAt, stallBrush, washBrush, WASH, SWING, lineBrush } from '../src/render/street.js';

const white = (b) => b.px.filter((c) => c === '#f2f6f8').length;
const same = (a, b) => a.px.every((c, i) => c === b.px[i]);

test('garden tiles that stand together are one bed, and only Hester\'s grows roses', () => {
  assert.deepEqual(bedsOf([['P', 'ǧ', 'ǧ'], ['ǧ', 'ǧ', 'ǧ'], ['ǧ', 'P', 'P']]), [{ x: 1, y: 0, w: 2, h: 2 }, { x: 0, y: 1, w: 1, h: 2 }]);
  assert.deepEqual(bedsOn('village').map(({ x, y, w, h, kind }) => [x, y, w, h, kind]), [[3, 15, 6, 2, 'kitchen'], [2, 22, 2, 2, 'roses']]);
  assert.deepEqual(bedsOn('town').map((b) => b.kind), ['kitchen']);
});

test('a bed fills its tiles, its rows keep inside its frame, and it looks different every season', () => {
  for (const kind of Object.keys(GROWS)) for (const [w, h] of [[2, 2], [3, 1], [6, 2]]) {
    const all = ['Spring', 'Summer', 'Autumn', 'Winter'].map((s) => bedBrush(w, h, kind, s));
    for (const b of all) assert.deepEqual([b.w, b.h], [w * T, h * T + TALL]);
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) assert.ok(!same(all[i], all[j]), `${kind} ${i} ${j}`);
    assert.ok(white(all[3]) > w * h * 60 && all.slice(0, 3).every((b) => !white(b)), 'snow in winter only');
    for (const y of rowsOf(h)) assert.ok(y > TALL + 6 && y < TALL + h * T - 3);
  }
});

test('a lamp\'s glass lights up, its light comes from the glass, and snow lies on it in winter', () => {
  const [a, b, w, h] = LAMP.glass, off = lampBrush(), on = lampBrush(true);
  for (let y = 0; y < LAMP.h; y++) for (let x = 0; x < LAMP.w; x++) if (x < a - 1 || x > a + w || y < b - 1 || y > b + h) assert.equal(on.at(x, y), off.at(x, y));
  assert.ok(!same(on, off)); assert.ok(white(lampBrush(false, true)) > 10 && !white(off));
  for (const [x, y] of Object.values(NIGHT_LIGHTS.lamps).flat()) { const g = glowAt(x, y); assert.ok(Math.abs(g.x - x * T - 8) <= 1 && g.y < y * T && g.y > (y - 2) * T); }
});

test('the Saturday stall shows each seller\'s goods, and none while it is shut', () => {
  const shut = stallBrush(), open = STALLS.sellers.map((s) => stallBrush(s.npc));
  open.forEach((b, i) => { assert.ok(!same(b, shut)); for (const o of open.slice(i + 1)) assert.ok(!same(b, o)); });
  assert.ok(white(stallBrush(null, true)) > 30 && !white(shut));
});

test('every line\'s washing is cut from the known pieces, fits its line and blows from its pegs', () => {
  for (const [map, lines] of Object.entries(CLOTHESLINES)) for (const l of lines) if (l.wash !== 'player') {
    for (const [k] of l.wash) assert.ok(WASH[k], `${map} ${k}`);
    assert.ok(l.wash.reduce((n, [k]) => n + WASH[k].w, 0) + l.wash.length <= l.w * T - 4, `${map} ${l.x},${l.y}`);
  }
  for (const k of Object.keys(WASH)) {
    const still = washBrush(k, '#c0504a'), blown = washBrush(k, '#c0504a', 2);
    for (let x = 0; x < still.w; x++) assert.equal(blown.at(x, 1), still.at(x, 1), 'its top edge stays put');
    assert.ok(!same(still, blown)); assert.equal(still.w, WASH[k].w + SWING * 2);
  }
  assert.ok(white(lineBrush(48, () => 0, true)) > 4);
});
