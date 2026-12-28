// 330: wind in the hair. The painted hair sways; nothing is drawn beside it, so no pixel of it can stand loose.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PERSON } from '../src/data/person.js';
import { FLUTTER } from '../src/data/animation.js';
import { HAIR_STYLES, LOOSE_HAIR, personParts } from '../src/data/people.js';
import { A, hairSway } from '../src/render/anchors.js';

test('loose hair sways a pixel downwind, tips and then all below the eyes, and rests in a light wind', () => {
  assert.equal(hairSway(0, 1), null); assert.equal(hairSway(FLUTTER.from - 0.01, 1), null); assert.equal(hairSway(undefined, 1), null);
  assert.equal(hairSway(0.9, 1).by, 1); assert.equal(hairSway(-0.9, 1).by, -1);
  const beat = 1 / FLUTTER.rate, froms = [0, 1, 2, 3].map((n) => hairSway(0.9, (n + 0.5) * beat).from);
  assert.deepEqual(froms, [A.shoulders, PERSON.h + A.mouth, A.shoulders, PERSON.h + A.mouth]);
  assert.ok(PERSON.h + A.mouth >= PERSON.h + A.eye + A.eyeRows, 'below the eyes');
});

test('the sway keeps its beat as a gust grows', () => {
  for (const t of [3.1, 500.1, 90000.1]) for (let w = FLUTTER.from; w < 1; w += 0.05) assert.deepEqual(hairSway(w, t), hairSway(FLUTTER.from, t), `lean ${w} at ${t} s`);
});

test('the head comes apart into what is under the hair, the hair and what is over it, in the order it is drawn', () => {
  for (const h of LOOSE_HAIR) {
    assert.ok(HAIR_STYLES[h], h);
    for (const extra of [{}, { hat: '#fff', hatStyle: 'straw' }, { hairTone: 'tips', hairColour2: '#d9a441', beard: 'full', marks: ['scar'] }]) {
      const { head, loose } = personParts({ hair: '#5a3a22', hairStyle: h, ...extra });
      assert.deepEqual([...loose.under, ...loose.hair, ...loose.over], head, h);
      assert.ok(loose.hair.length && loose.hair.every(([b]) => /^(hair|tone):/.test(b)), h);
      assert.ok(![...loose.under, ...loose.over].some(([b]) => /^(hair|tone):/.test(b)), h);
    }
  }
  for (const h of ['short', 'bald', 'buzz', 'crop', 'bun', 'pigtails']) assert.equal(personParts({ hair: '#5a3a22', hairStyle: h }).loose, null, `${h} stays still`);
  assert.equal(personParts({ hair: '#5a3a22', hairStyle: 'long', hat: '#fff', hatStyle: 'veil' }).loose, null, 'tucked in a veil');
});

test('no pixel is drawn beside a person for the wind', () => {
  assert.doesNotMatch(readFileSync('src/render/sprites.js', 'utf8'), /flutter\(/);
});
