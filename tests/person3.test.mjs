// 182a: the chibi person sheet, drawn behind a flag (data/person.js) until roadmap 183f switches to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERSON as drawn, peopleSet, bigPeople, fill, PEOPLE_SET } from '../src/data/person.js';
import { PERSON as SMALL } from '../src/data/personSheet.js';
import { PERSON3 } from '../src/data/personSheet3.js';
import { SHEETS_IDLE } from '../src/data/sprites.js';
import { drawnPart, headParts, lookOf, EYES, BROWS, NOSES, MOUTHS, FACES, MARKS, HAIR_STYLES, BEARDS, OUTFITS, EXTRAS, EARRINGS, NECKLACES, BODY_TYPES } from '../src/data/people.js';
import { gradient } from '../src/render/ramp.js';

test('183f: players get person3; the old sheets are behind a flag until they are retired', () => {
  assert.equal(PEOPLE_SET, '');
  assert.equal(drawn.sheet, 'person3');
  assert.equal(peopleSet('small', null), 'small');
  assert.equal(peopleSet(null, 'small'), 'small');
  assert.equal(peopleSet('big', 'small'), 'big');      // the address wins over storage
  assert.equal(peopleSet('chibi', null), '');          // the old flag for person3: now the default
  assert.equal(peopleSet('huge', null), '');
  assert.equal(bigPeople('small', null), false);       // the 16 x 32 flag is still only 'big'
  assert.ok(!SHEETS_IDLE.includes('person3'));         // the sheet drawn is preloaded
  assert.ok(SHEETS_IDLE.includes('person'));           // the 16 x 20 one is not
});

// 183b: the chibi sheet is now built from Nuno's full-colour art (tools/sprites/person_full.py) at 24 x 32.
test('the chibi sheet is 24 x 32 with its feet at the bottom centre and anchors inside the frame', () => {
  assert.equal(PERSON3.w, 24); assert.equal(PERSON3.h, 32); assert.deepEqual(PERSON3.origin, [-12, -32]);
  assert.equal(PERSON3.full, true);
  const A = PERSON3.anchors;
  assert.ok(-32 < A.eye && A.eye < A.mouth && A.mouth < A.hem && A.hem < 0);
  assert.ok(0 < A.shoulders && A.shoulders < A.hips && A.hips < 32);
  assert.ok(A.eyeRows >= 2, 'the eyes are at least two rows tall, so a blink covers them');
  for (const d of ['down', 'left', 'right']) assert.ok(A.eyes[d].length >= 2 && A.eyes[d].every((x) => Math.abs(x) < 12), d);   // the left view is drawn, so its eyes are its own
  assert.ok(A.head[1] - A.head[0] + 1 >= 14, 'a big head');
});

test('it has the body, the drawn head and two hands in every view and step, inside the frame', () => {
  for (const b of ['body|skin', 'body|shirt', 'body|pants', 'body|shoes', 'body|ink', 'eyes:round|eye', 'eyes:round|ink', 'hair:short|hair'])
    assert.ok(PERSON3.layers.includes(b), b);
  for (const d of ['down', 'up', 'left', 'right']) {
    assert.equal(PERSON3.hands.adult[d].length, PERSON3.steps, d);
    for (const step of PERSON3.hands.adult[d]) {
      assert.equal(step.length, 2, d);
      for (const [x, y] of step) assert.ok(Math.abs(x) < 12 && y < 0 && y > PERSON3.anchors.eye, `${d} hand ${x},${y}`);
    }
  }
  for (const cols of [PERSON3.seated, ...Object.values(PERSON3.poses)]) for (const d of ['down', 'up', 'left', 'right']) assert.ok(cols[d] < PERSON3.columns);
  for (const [x, y] of Object.values(PERSON3.poseHands.umbrella)) assert.ok(Math.abs(x) < 12 && y < 0 && y > -32);
});

test('filled, every body and style of the small sheet still resolves, so any look draws', () => {
  const P = fill(PERSON3, SMALL);
  assert.deepEqual(P.styles, SMALL.styles);
  for (const k of Object.keys(SMALL.bodies)) for (const d of ['down', 'up', 'left', 'right']) assert.equal(P.hands[k][d].length, PERSON3.steps, `${k} ${d}`);
});

test('a part the full-colour sheet has not drawn yet falls back to the next best', () => {
  const has = new Set(PERSON3.layers.map((b) => b.split('|')[0])), F = PERSON3.fallback;
  assert.equal(drawnPart('hair:bob', has, F), 'hair:bob');              // 183d: drawn now
  assert.equal(drawnPart('eyes:sleepy', has, F), 'eyes:round');         // an eye style not drawn yet
  assert.equal(drawnPart('body^stout', has, F), 'body');               // a body type not drawn: the plain body
  assert.equal(drawnPart('body^broad', has, F), 'body^broad');          // 183e: drawn now
  assert.equal(drawnPart('hat:fez', has, F), 'hat:fez');                // nothing to stand in: not drawn
  assert.equal(drawnPart('hair:bob', has, undefined), 'hair:bob');      // the other sheets: as they are
});

// 183d: the hair styles and beards from art/person3/hair.png, over a bald head.
test('every hair style and beard a look can pick is drawn on the chibi sheet, over a bald head', () => {
  for (const [kind, styles] of [['hair', HAIR_STYLES], ['beard', BEARDS]]) for (const k of Object.keys(styles)) {
    assert.ok(PERSON3.styles[kind].includes(k), `${kind}:${k} in styles`);
    assert.ok(PERSON3.layers.some((b) => b.startsWith(`${kind}:${k}|`)), `${kind}:${k} drawn`);
  }
  assert.ok(!PERSON3.fallback.hair && !PERSON3.fallback.bald, 'no stand-in hair and no skin-coloured dome any more');
  assert.ok(!PERSON3.layers.some((b) => b.startsWith('body|hair')), 'the body is bald: its hair is a style');
  const L = lookOf({ hair: '#000', skin: '#fff', hairStyle: 'bob', beard: 'goatee' });
  assert.deepEqual([L.hair, L.beard], ['bob', 'goatee']);
  const parts = headParts(L, '', true);
  assert.ok(parts.indexOf('beard:goatee') > parts.indexOf('hair:bob'), 'the beard over the hair');
});

test('the gradient map keeps the colour picked at the middle grey, an outline below and a lit tone above', () => {
  const G = gradient('#c8743c'), at = (g) => [...G.slice(g * 3, g * 3 + 3)];
  assert.deepEqual(at(204), [0xc8, 0x74, 0x3c]);
  const lum = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
  for (let g = 1; g <= 204; g++) assert.ok(lum(at(g)) >= lum(at(g - 1)) - 0.5, `darker below the colour at ${g}`);
  assert.ok(lum(at(0)) < 40 && lum(at(255)) > lum(at(204)));
});

// 183c: Nuno's faces (art/person3/faces.png), and the walking and seated frames drawn in art/person3/body.png.
test('every face style a look can pick is drawn on the chibi sheet, in each view that shows a face', () => {
  const kinds = { eyes: EYES, brows: BROWS, nose: NOSES, mouth: MOUTHS, face: FACES, mark: MARKS };
  for (const [kind, styles] of Object.entries(kinds)) for (const k of Object.keys(styles)) {
    assert.ok(PERSON3.styles[kind].includes(k), `${kind}:${k} in styles`);
    assert.ok(PERSON3.layers.some((b) => b.startsWith(`${kind}:${k}|`)), `${kind}:${k} drawn`);
  }
  assert.equal(drawnPart('eyes:narrow', new Set(PERSON3.layers.map((b) => b.split('|')[0])), PERSON3.fallback), 'eyes:narrow');
});

test('on the chibi sheet the face is drawn over the hair; on the others under it', () => {
  const L = lookOf({ hair: '#000', skin: '#fff', hairStyle: 'short', brows: 'thick', mouth: 'grin', marks: ['mole'], hat: '#a33', hatStyle: 'straw' });
  const over = headParts(L, '', true), under = headParts(L, '', false);
  assert.ok(over.indexOf('brows:thick') > over.indexOf('hair:short') && over.indexOf('mark:mole') < over.indexOf('hat:straw'));
  assert.ok(under.indexOf('brows:thick') < under.indexOf('hair:short'));
  assert.deepEqual([...over].sort(), [...under].sort());   // the same parts, only the order changes
  assert.equal(PERSON3.faceOver, true);
});

test('the walk sinks a pixel on each step and the seated frames are their own, the head two lower', () => {
  assert.deepEqual(PERSON3.bobs, [0, 1, 0, 1]);   // stand, step a, pass, step b: as the 16 x 32 sheet
  assert.equal(PERSON3.anchors.seat, 2);
  const stand = new Set(['down', 'up', 'left', 'right'].map((d) => PERSON3.dirs[d] * PERSON3.steps));
  for (const d of ['down', 'up', 'left', 'right']) {
    assert.ok(!stand.has(PERSON3.seated[d]), `${d} seated is drawn`);
    assert.ok(PERSON3.seated[d] >= PERSON3.steps * 4 && PERSON3.seated[d] < PERSON3.columns);
  }
});

// 183e: hats, extras, jewels, the satchel, outfits, the child and the body types, from art/person3.
test('everything a look can wear is drawn on the chibi sheet, on every body', () => {
  const has = (part) => PERSON3.layers.some((b) => b.startsWith(`${part}|`));
  for (const k of SMALL.styles.hat) assert.ok(has(`hat:${k}`), `hat:${k}`);   // every hat the game offers
  for (const k of Object.keys(EXTRAS)) assert.ok(has(`extra:${k}`), `extra:${k}`);
  for (const k of [...Object.keys(EARRINGS), ...Object.keys(NECKLACES)]) assert.ok(has(`jewel:${k}`), `jewel:${k}`);
  for (const t of ['', ...Object.keys(BODY_TYPES).map((t) => `^${t}`)]) {
    assert.ok(has(`body${t}`) && has(`gear:bag${t}`), `body${t}`);
    for (const k of Object.keys(OUTFITS)) assert.ok(has(`outfit:${k}${t}`), `outfit:${k}${t}`);
  }
  assert.ok(has('body:child'));
  for (const k of PERSON3.styles.hair) assert.ok(has(`hair:${k}@hat`), `hair:${k}@hat`);   // trimmed under a hat
  const tinted = new Set(PERSON3.layers.map((b) => b.split('|')[1]));
  for (const k of ['hat', 'band', 'scarf', 'jewel', 'bag', 'acc']) assert.ok(tinted.has(k), `a ${k} band`);
});

test('a child and the body types: heads where their bodies put them, hands for every step', () => {
  const B = PERSON3.bodies;
  assert.ok(B.child.dy > 0 && B.child.bob === false, 'a child: the head lower, no walking bob');
  assert.ok(B.tall.dy < 0 && B.petite.dy > 0 && B.slim.dy === 0 && B.broad.dy === 0 && B.round.dy === 0);
  for (const k of ['child', ...Object.keys(BODY_TYPES)]) for (const d of ['down', 'up', 'left', 'right']) {
    assert.equal(PERSON3.hands[k][d].length, PERSON3.steps, `${k} ${d}`);
    for (const step of PERSON3.hands[k][d]) for (const [x, y] of step) assert.ok(Math.abs(x) < 12 && y < 0, `${k} ${d} ${x},${y}`);
  }
  assert.ok(PERSON3.openHats.includes('hood') && PERSON3.openHats.includes('garland'), 'the hood shows the fringe');
});
