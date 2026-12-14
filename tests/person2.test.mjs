// 181b: the 24 x 48 person sheet, drawn behind a flag (data/person.js) until roadmap 181f switches to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERSON as drawn, bigPeople, fill, BIG_PEOPLE } from '../src/data/person.js';
import { PERSON as SMALL } from '../src/data/personSheet.js';
import { PERSON2 } from '../src/data/personSheet2.js';
import { personParts } from '../src/data/people.js';

test('players get the 16 x 20 sheet unless the flag asks for the new one', () => {
  assert.equal(BIG_PEOPLE, false);
  assert.equal(drawn, SMALL);
  assert.equal(bigPeople('big', null), true);
  assert.equal(bigPeople(null, 'big'), true);
  assert.equal(bigPeople(null, null), false);
  assert.equal(bigPeople('20', '1'), false);
});

test('the new sheet is 24 x 48, its anchors inside the frame', () => {
  assert.equal(PERSON2.w, 24); assert.equal(PERSON2.h, 48); assert.deepEqual(PERSON2.origin, [-12, -48]);
  const A = PERSON2.anchors;
  assert.deepEqual(PERSON2.bobs, [0, 1, 0, 1]);   // up on the passing frame, down on each footfall
  assert.ok(-48 < A.eye && A.eye < A.mouth && A.mouth < A.hem && A.hem < 0);
  assert.ok(0 < A.shoulders && A.shoulders < A.hips && A.hips < 48);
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
  assert.equal(P.h, 48);
});

test('the new sheet has the body and the test head', () => {
  for (const b of ['body|skin', 'body|shirt', 'body|pants', 'body|shoes', 'eyes:round|eye', 'brows:soft|brow', 'mouth:small|skin', 'hair:short|hair'])
    assert.ok(PERSON2.layers.includes(b), b);
  const hands = PERSON2.hands.adult.down[0];
  assert.ok(hands.length >= 2 && hands.every(([, y]) => y > PERSON2.anchors.hem - 2 && y < 0));
  assert.ok(personParts({ hair: 'short', skin: '#e0b090' }));
});

// 181b: the new sheet is coloured by ramps: a lit tone above the colour, each shade darker, turned towards blue-violet.
import { ramp, toneOf, towardCool } from '../src/render/ramp.js';
const lum = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
test('a ramp darkens tone by tone and the outline is near-black', () => {
  for (const hex of ['#eebe96', '#d66046', '#42548c', '#784828', '#ffffff', '#000000']) {
    const R = ramp(hex);
    assert.ok(lum(R[240]) >= lum(R[255]) && lum(R[255]) >= lum(R[205]) && lum(R[205]) >= lum(R[160]) && lum(R[160]) >= lum(R[105]), hex);
    assert.ok(lum(R[105]) <= 45, hex);
  }
  assert.deepEqual(ramp('#d66046')[255], [214, 96, 70]);   // the colour picked is the colour drawn
});
test('shades turn towards blue-violet the short way, never past it', () => {
  assert.equal(towardCool(25, 10), 15);     // skin goes redder
  assert.equal(towardCool(220, 10), 230);   // blue goes violet
  assert.equal(towardCool(245, 10), 250);   // never past
  assert.deepEqual([255, 240, 230, 205, 183, 160, 133, 105].map(toneOf), [255, 240, 240, 205, 205, 160, 160, 105]);
});
