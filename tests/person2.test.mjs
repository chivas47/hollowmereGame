// 181b: the 16 x 32 person sheet, drawn behind a flag (data/person.js) until roadmap 181f switches to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERSON as drawn, bigPeople, fill, BIG_PEOPLE } from '../src/data/person.js';
import { PERSON as SMALL } from '../src/data/personSheet.js';
import { PERSON2 } from '../src/data/personSheet2.js';
import { personParts } from '../src/data/people.js';

test('players get person3 (183f) unless the flag asks for the 16 x 32 one', () => {
  assert.equal(BIG_PEOPLE, false);
  assert.equal(drawn.sheet, 'person3');
  assert.equal(bigPeople('big', null), true);
  assert.equal(bigPeople(null, 'big'), true);
  assert.equal(bigPeople(null, null), false);
  assert.equal(bigPeople('20', '1'), false);
});

test('the new sheet is 16 x 32, its anchors inside the frame', () => {
  assert.equal(PERSON2.w, 16); assert.equal(PERSON2.h, 32); assert.deepEqual(PERSON2.origin, [-8, -32]);
  const A = PERSON2.anchors;
  assert.deepEqual(PERSON2.bobs, [0, 1, 0, 1]);   // up on the passing frame, down on each footfall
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

// 181b2: builds and poses at 16 x 32.
test('the new sheet has a child and the five body types, tall and petite two rows apart', () => {
  assert.deepEqual(Object.keys(PERSON2.bodies).sort(), ['adult', 'broad', 'child', 'petite', 'round', 'slim', 'tall']);
  assert.deepEqual(PERSON2.styles.body, ['slim', 'broad', 'round', 'tall', 'petite']);
  assert.equal(PERSON2.bodies.tall.dy, -2); assert.equal(PERSON2.bodies.petite.dy, 2);
  assert.deepEqual(PERSON2.bodies.child, { dy: 5, bob: false });
  for (const b of ['body:child|skin', 'body^broad|shirt', 'body^slim|pants', 'body^tall|shoes']) assert.ok(PERSON2.layers.includes(b), b);
  for (const k of Object.keys(PERSON2.bodies)) for (const d of ['down', 'up', 'left', 'right']) assert.equal(PERSON2.hands[k][d].length, PERSON2.steps, `${k} ${d}`);
});

test('the new sheet has the 12 idle poses and an umbrella hand for every body', () => {
  assert.deepEqual(Object.keys(PERSON2.poses), Object.keys(SMALL.poses));
  for (const [k, B] of Object.entries(PERSON2.bodies)) {
    if (k === 'adult' || k === 'child') continue;
    for (const d of ['down', 'up', 'left', 'right']) {
      const [x, y] = B.poseHands.umbrella[d];
      assert.ok(x >= -8 && x < 8 && y > -32 && y < 0, `${k} ${d}`);
    }
  }
});

test('a hand raised to the head is drawn over it, on the sheets that raise one', () => {
  for (const b of ['reach|skin', 'reach^broad|skin', 'reach:child|skin']) assert.ok(PERSON2.layers.includes(b), b);
  assert.ok(fill(PERSON2, SMALL).layers.includes('reach|shirt'));
  assert.equal(SMALL.layers.some((b) => b.startsWith('reach')), false);
  assert.ok(personParts({ hair: 'short', skin: '#e0b090' }).over.length, 'the sheet drawn (person3, 183f) has a reach part too');
});

// 181c: faces at 16 x 32.
test('every face style of the small sheet is drawn on the new one', () => {
  for (const kind of ['face', 'eyes', 'brows', 'nose', 'mouth', 'mark'])
    for (const k of SMALL.styles[kind]) assert.ok(PERSON2.layers.some((b) => b.startsWith(`${kind}:${k}|`)), `${kind}:${k}`);
});

test('face anchors: every column of an eye, the cheeks beside them, the head wider than the face', () => {
  for (const P of [SMALL, PERSON2]) {
    const A = P.anchors, d = A.eyes.down;
    assert.deepEqual(A.eyes.left, A.eyes.right.map((x) => -1 - x));
    assert.ok(A.cheeks.down[0] <= d[0] && A.cheeks.down[1] >= d[d.length - 1]);   // under or beside the outer eyes
    assert.ok(A.eye < A.cheek && A.cheek <= A.mouth);
    assert.ok(A.head[0] < d[0] && A.head[1] > d[d.length - 1]);
  }
  assert.deepEqual(SMALL.anchors.cheeks.down, [-3, 2]);   // the 16 x 20 blush stays where it was
  assert.deepEqual(PERSON2.anchors.eyes.down, [-4, -3, 2, 3]);   // two-pixel eyes, whites included
});

// 181d: hair at 16 x 32.
test('every hair style and beard of the small sheet is drawn on the new one, with its hat trim and tones', () => {
  for (const k of SMALL.styles.hair) {
    assert.ok(PERSON2.layers.includes(`hair:${k}|hair`), k);
    assert.ok(PERSON2.layers.some((b) => b.startsWith(`hair:${k}@hat|`)), `${k}@hat`);
  }
  for (const k of SMALL.styles.beard) assert.ok(PERSON2.layers.includes(`beard:${k}|beard`), k);
  for (const m of SMALL.styles.tone) assert.ok(PERSON2.layers.some((b) => b.startsWith(`tone:long~${m}|`)), m);
});

// 181e: clothes, hats and accessories at 16 x 32.
test('every outfit, hat, accessory and the satchel of the small sheet is on the new one, for every body type', () => {
  for (const kind of ['outfit', 'hat', 'extra', 'jewel', 'gear']) assert.deepEqual(PERSON2.styles[kind], SMALL.styles[kind], kind);
  const worn = (b) => b.startsWith('outfit:') || b.startsWith('gear:') || b.startsWith('arms:');
  for (const k of [...SMALL.styles.outfit.map((s) => `outfit:${s}`), 'gear:bag', 'arms:short', 'arms:mittens']) {
    for (const t of ['', ...SMALL.styles.body.map((s) => `^${s}`)]) assert.ok(PERSON2.layers.some((b) => worn(b) && b.startsWith(`${k}${t}|`)), `${k}${t}`);
  }
});

test('a hat trims the hair under it, a garland does not', () => {
  const p = { skin: '#e8b48a', hair: '#5a3a22', shirt: '#c8524a', pants: '#3f5a7a', hairStyle: 'long', hat: '#4a7a3a' };
  const hair = (look) => personParts(look).head.map(([b]) => b).find((b) => b.startsWith('hair:'));
  assert.equal(hair({ ...p, hatStyle: 'straw' }), 'hair:long@hat|hair');
  assert.equal(hair({ ...p, hatStyle: 'garland' }), 'hair:long|hair');
  assert.equal(hair({ ...p, hat: null }), 'hair:long|hair');
  assert.equal(PERSON2.hatLine, 3);   // the hair from row 7 (the brows' row) shows under a brim on row 6
});
