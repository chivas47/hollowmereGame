// 180b: face parts and marks on the person sheet. A look that names none keeps the face everyone had.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERSON } from '../src/data/person.js';   // 183f: the sheet the game draws
import { EYES, BROWS, NOSES, MOUTHS, FACES, MARKS, EYE_INK, lookOf, personParts, personLayers } from '../src/data/people.js';
import { LOOKS, randomLook } from '../src/data/profile.js';
import { HAIR_STYLES, BEARDS } from '../src/data/people.js';

const LABELS = { eyes: EYES, brows: BROWS, nose: NOSES, mouth: MOUTHS, face: FACES, mark: MARKS };

test('every face part the creator offers is drawn on the sheet, and nothing on the sheet is unlabelled', () => {
  for (const [kind, labels] of Object.entries(LABELS)) assert.deepEqual([...PERSON.styles[kind]].sort(), Object.keys(labels).sort(), kind);
});

test('a look without face fields has round eyes in the old eye colour, soft brows and nothing else', () => {
  const L = lookOf({ skin: '#f0c8a0', hair: '#5a3a22' });
  assert.deepEqual([L.face, L.eyes, L.brows, L.nose, L.mouth, L.marks], [null, 'round', 'soft', null, null, []]);
  const head = personParts({ skin: '#f0c8a0', hair: '#5a3a22' }).head.map(([b]) => b.split('|')[0]);
  assert.deepEqual([...new Set(head)], PERSON.faceOver ? ['hair:short', 'eyes:round', 'brows:soft'] : ['eyes:round', 'brows:soft', 'hair:short']);   // 183c: over the hair where the sheet says
  assert.equal(personLayers({ hair: '#5a3a22' }).find(([b]) => b === 'eyes:round|eye')[1], EYE_INK);
  assert.ok(!PERSON.layers.some((b) => b.startsWith('body') && b.endsWith('|eye')), 'the eyes left the body');
});

test('brows (245): soft unless picked, none only when None is picked, an unknown one soft', () => {
  assert.equal(lookOf({}).brows, 'soft'); assert.equal(lookOf({ small: true }).brows, 'soft');
  assert.equal(lookOf({ brows: '' }).brows, null);
  assert.equal(lookOf({ brows: 'thick' }).brows, 'thick'); assert.equal(lookOf({ brows: 'wings' }).brows, 'soft');
  assert.ok(!personParts({ hair: '#5a3a22', brows: '' }).head.some(([b]) => b.startsWith('brows:')));
});

test('face parts are drawn under the hair (over it on a faceOver sheet), the beard and hat, brows in the hair colour unless chosen', () => {
  const p = { hair: '#d9a441', eyes: 'lashes', eyeColour: '#3d6a8f', brows: 'thick', nose: 'long', mouth: 'smile', face: 'square',
    marks: ['scar', 'freckles', 'scar', 'wings'], beard: 'full', hat: '#fff', hatStyle: 'cap' };
  const order = [...new Set(personParts(p).head.map(([b]) => b.split('|')[0]))];
  const face = ['face:square', 'eyes:lashes', 'brows:thick', 'nose:long', 'mouth:smile', 'mark:scar', 'mark:freckles'];
  assert.deepEqual(order, [...(PERSON.faceOver ? ['hair:short@hat', ...face] : [...face, 'hair:short@hat']), 'beard:full', 'hat:cap']);   // 183c: person3 draws the face over the hair
  const col = Object.fromEntries(personLayers(p));
  assert.equal(col['eyes:lashes|eye'], '#3d6a8f'); assert.equal(col['brows:thick|brow'], '#d9a441');
  assert.equal(Object.fromEntries(personLayers({ ...p, browColour: '#2b211a' }))['brows:thick|brow'], '#2b211a');
  assert.equal(lookOf({ eyes: 'cat', nose: 'beak' }).eyes, 'round', 'an unknown style falls back');
});

test('Randomise with the face gives only real parts and colours', () => {
  let n = 7; const R = () => ((n = (n * 9301 + 49297) % 233280) / 233280);
  const face = { eyes: Object.keys(EYES), brows: Object.keys(BROWS), nose: Object.keys(NOSES), mouth: Object.keys(MOUTHS), face: Object.keys(FACES), marks: Object.keys(MARKS) };
  for (let i = 0; i < 200; i++) {
    const L = randomLook(R, Object.keys(HAIR_STYLES), Object.keys(BEARDS), face);
    assert.ok(EYES[L.eyes] && LOOKS.eyeColour.includes(L.eyeColour));
    for (const k of ['brows', 'nose', 'mouth', 'face']) assert.ok(L[k] === '' || face[k].includes(L[k]), k);
    assert.ok(L.marks.every((m) => MARKS[m]));
  }
});
