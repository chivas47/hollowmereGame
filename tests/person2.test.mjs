// 181b: the 16 x 32 person sheet, drawn behind a flag (data/person.js) until roadmap 181f switches to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERSON as drawn, bigPeople, fill, BIG_PEOPLE } from '../src/data/person.js';
import { PERSON as SMALL } from '../src/data/personSheet.js';
import { PERSON2 } from '../src/data/personSheet2.js';
import { personParts } from '../src/data/people.js';

test('players get the 16 x 20 sheet unless the flag asks for 32', () => {
  assert.equal(BIG_PEOPLE, false);
  assert.equal(drawn, SMALL);
  assert.equal(bigPeople('32', null), true);
  assert.equal(bigPeople(null, '32'), true);
  assert.equal(bigPeople(null, null), false);
  assert.equal(bigPeople('20', '1'), false);
});

test('the 16 x 32 sheet is 32 tall, its anchors inside the frame', () => {
  assert.equal(PERSON2.w, 16); assert.equal(PERSON2.h, 32); assert.equal(PERSON2.origin[1], -32);
  const A = PERSON2.anchors;
  assert.ok(-32 < A.eye && A.eye < A.mouth && A.mouth < A.hem && A.hem < 0);
  assert.ok(0 < A.shoulders && A.shoulders < A.hips && A.hips < 32);
  assert.deepEqual(A.eyes.left, A.eyes.right.map((x) => -1 - x));
});

test('filled, every body and style of the small sheet still resolves, so any look draws', () => {
  const P = fill(PERSON2, SMALL);
  assert.deepEqual(P.styles, SMALL.styles);
  for (const k of Object.keys(SMALL.bodies)) {
    assert.ok(P.bodies[k], k);
    for (const dir of ['down', 'up', 'left', 'right']) assert.equal(P.hands[k][dir].length, PERSON2.steps, `${k} ${dir}`);
  }
  assert.deepEqual(P.layers, PERSON2.layers);
  assert.equal(P.h, 32);
});

test('the 16 x 32 sheet has the body and the test head', () => {
  for (const b of ['body|skin', 'body|shirt', 'body|pants', 'body|shoes', 'eyes:round|eye', 'brows:soft|brow', 'mouth:small|ink', 'hair:short|hair'])
    assert.ok(PERSON2.layers.includes(b), b);
  const hands = PERSON2.hands.adult.down[0];
  assert.ok(hands.length >= 2 && hands.every(([, y]) => y > PERSON2.anchors.hem - 2 && y < 0));
  assert.ok(personParts({ hair: 'short', skin: '#e0b090' }));
});
