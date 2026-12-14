// 182a: the 32 x 40 chibi person sheet, drawn behind a flag (data/person.js) until roadmap 182f switches to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERSON as drawn, peopleSet, bigPeople, fill, PEOPLE_SET } from '../src/data/person.js';
import { PERSON as SMALL } from '../src/data/personSheet.js';
import { PERSON3 } from '../src/data/personSheet3.js';
import { SHEETS_IDLE } from '../src/data/sprites.js';

test('the flag picks a sheet; players still get the 16 x 20 one', () => {
  assert.equal(PEOPLE_SET, '');
  assert.equal(drawn, SMALL);
  assert.equal(peopleSet('chibi', null), 'chibi');
  assert.equal(peopleSet(null, 'chibi'), 'chibi');
  assert.equal(peopleSet('big', 'chibi'), 'big');      // the address wins over storage
  assert.equal(peopleSet('huge', null), '');
  assert.equal(bigPeople('chibi', null), false);       // the 16 x 32 flag is still only 'big'
  assert.ok(SHEETS_IDLE.includes('person3'));          // built, never preloaded while it is not drawn
});

test('the chibi sheet is 32 x 40 with its feet at the bottom centre and anchors inside the frame', () => {
  assert.equal(PERSON3.w, 32); assert.equal(PERSON3.h, 40); assert.deepEqual(PERSON3.origin, [-16, -40]);
  const A = PERSON3.anchors;
  assert.ok(-40 < A.eye && A.eye < A.mouth && A.mouth < A.hem && A.hem < 0);
  assert.ok(0 < A.shoulders && A.shoulders < A.hips && A.hips < 40);
  assert.ok(A.eye - -40 > 4 && A.mouth > -28, 'a big head: the face low in it, about 60% of the height above the collar');
  assert.deepEqual(A.eyes.left, A.eyes.right.map((x) => -1 - x));
  assert.ok(A.head[1] - A.head[0] + 1 >= 16, 'the head is at least 16 columns wide');
});

test('it has the body, the five body types and the test head', () => {
  for (const b of ['body|skin', 'body|shirt', 'body|pants', 'body|shoes', 'eyes:round|eye', 'brows:soft|brow', 'mouth:small|ink', 'hair:short|hair', 'hair:short@hat|hair', 'body^broad|shirt', 'body^tall|pants'])
    assert.ok(PERSON3.layers.includes(b), b);
  for (const d of ['down', 'up', 'left', 'right']) {
    assert.equal(PERSON3.hands.adult[d].length, PERSON3.steps, d);
    for (const step of PERSON3.hands.adult[d]) for (const [x, y] of step) assert.ok(Math.abs(x) < 16 && y < 0 && y > PERSON3.anchors.hem - 4, `${d} hand ${x},${y}`);
  }
  assert.equal(PERSON3.hands.adult.down[0].length >= 2, true);
});

test('filled, every body and style of the small sheet still resolves, so any look draws', () => {
  const P = fill(PERSON3, SMALL);
  assert.deepEqual(P.styles, SMALL.styles);
  for (const k of Object.keys(SMALL.bodies)) for (const d of ['down', 'up', 'left', 'right']) assert.equal(P.hands[k][d].length, PERSON3.steps, `${k} ${d}`);
  assert.equal(P.w, 32);
});

// 182b: a child and the 12 idle poses at 32 x 40.
test('the chibi sheet has a child, the head 4 rows lower, with hands below its chin', () => {
  assert.deepEqual(PERSON3.bodies.child, { dy: 4, bob: false });   // 182b
  for (const b of ['body:child|skin', 'body:child|shirt', 'body:child|pants', 'body:child|shoes', 'reach:child|skin']) assert.ok(PERSON3.layers.includes(b), b);
  for (const d of ['down', 'up', 'left', 'right']) {
    assert.equal(PERSON3.hands.child[d].length, PERSON3.steps, d);
    for (const step of PERSON3.hands.child[d]) for (const [, y] of step) assert.ok(y > -7 && y < 0, `child ${d} hand at ${y}`);
  }
  assert.equal(PERSON3.hands.child.down[0].length >= 2, true);
});

test('the chibi sheet has the 12 idle poses and an umbrella hand inside the frame for every body', () => {
  assert.deepEqual(Object.keys(PERSON3.poses), Object.keys(SMALL.poses));
  for (const [pose, dirs] of Object.entries(PERSON3.poses)) for (const d of ['down', 'up', 'left', 'right']) assert.ok(dirs[d] < PERSON3.columns, `${pose} ${d}`);
  for (const [k, B] of Object.entries(PERSON3.bodies)) {
    if (k === 'adult' || k === 'child') continue;
    for (const d of ['down', 'up', 'left', 'right']) {
      const [x, y] = B.poseHands.umbrella[d];
      assert.ok(x >= -16 && x < 16 && y > -40 && y < PERSON3.anchors.hem, `${k} ${d}`);
    }
  }
  assert.ok(PERSON3.layers.includes('reach|shirt'), 'a raised arm is drawn over the head');
});

// 182c: every face part at 32 x 40, inside the face the blink and the faces cover.
test('the chibi sheet draws every face style the creator offers', () => {
  for (const kind of ['face', 'eyes', 'brows', 'nose', 'mouth', 'mark'])
    for (const s of SMALL.styles[kind]) assert.ok(PERSON3.layers.some((b) => b.startsWith(`${kind}:${s}|`)), `${kind}:${s}`);
  assert.deepEqual(PERSON3.styles.eyes, SMALL.styles.eyes);
});

// 182d: every hair style (and its under-hat trim and second colours) and beard at 32 x 40.
test('the chibi sheet draws every hair style, its hat trim and tones, and every beard', () => {
  for (const s of SMALL.styles.hair) {
    for (const b of [`hair:${s}|hair`, `hair:${s}@hat|hair`]) assert.ok(PERSON3.layers.includes(b) || s === 'bald' && b.includes('@hat'), b);
    for (const m of SMALL.styles.tone) assert.ok(PERSON3.layers.some((b) => b.startsWith(`tone:${s}~${m}|`)) || s === 'bald', `tone:${s}~${m}`);
  }
  for (const s of SMALL.styles.beard) assert.ok(PERSON3.layers.includes(`beard:${s}|beard`), s);
});

// 182e: every outfit, hat, extra, jewel, the satchel and the automatic arms at 32 x 40, so nothing the creator offers
// vanishes on the chibi sheet; outfits come in every body type, so a broad neighbour's coat fits.
test('the chibi sheet draws every outfit, hat, extra, jewel and the satchel', () => {
  for (const kind of ['outfit', 'hat', 'extra', 'jewel', 'gear', 'arms']) {
    assert.deepEqual(PERSON3.styles[kind], SMALL.styles[kind], kind);
    for (const s of SMALL.styles[kind]) assert.ok(PERSON3.layers.some((b) => b.startsWith(`${kind}:${s}|`)), `${kind}:${s}`);
  }
  for (const s of SMALL.styles.outfit) for (const t of ['slim', 'broad', 'round', 'tall', 'petite'])
    assert.ok(PERSON3.layers.some((b) => b.startsWith(`outfit:${s}^${t}|`)), `${s}^${t}`);
});
