// 180d: body types, the adult's frames reshaped (tools/sprites/person.py), worn parts following the type.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERSON } from '../src/data/person.js';   // 183f: the sheet the game draws
import { BODY_TYPES, lookOf, personParts } from '../src/data/people.js';
import { randomLook, LOOKS } from '../src/data/profile.js';
import { handsOf } from '../src/render/holding.js';

const p = { skin: '#c68a5e', hair: '#b5452f', shirt: '#5a8fc8', pants: '#2f3f5a' };
const names = (bands) => [...new Set(bands.map(([b]) => b.split('|')[0]))];

test('every body type is on the sheet with its head offset and hands, and every one is labelled', () => {
  assert.deepEqual([...PERSON.styles.body].sort(), Object.keys(BODY_TYPES).sort());
  for (const t of PERSON.styles.body) {
    assert.ok(PERSON.bodies[t] && PERSON.hands[t], t);
    for (const layer of ['skin', 'shirt', 'pants', 'shoes']) assert.ok(PERSON.layers.includes(`body^${t}|${layer}`), `${t} ${layer}`);
    for (const o of PERSON.styles.outfit) assert.ok(PERSON.layers.some((b) => b.startsWith(`outfit:${o}^${t}|`)), `${o} on ${t}`);
    assert.ok(PERSON.bodies[t].poseHands.umbrella.down, `${t} umbrella hand`);
  }
  assert.ok(PERSON.bodies.tall.dy < 0, 'a tall body carries the head higher');   // 183f: by the sheet's own rows (person3: 2)
  assert.ok(PERSON.bodies.petite.dy > 0, 'a petite one lower');
});

test('a body type dresses its own body, outfit, satchel and sleeves; the head is shared, moved by dy', () => {
  const look = { ...p, bodyType: 'tall', outfit: 'coat', bag: '#7a4a2a', sleeves: 'short' };
  const P = personParts(look);
  assert.deepEqual(names(P.body), ['body^tall', 'outfit:coat^tall', 'gear:bag^tall', 'arms:short^tall']);
  assert.ok(names(P.head).includes('hair:short') && names(P.head).includes('eyes:round'));
  assert.equal(P.dy, PERSON.bodies.tall.dy);
  assert.deepEqual(handsOf(look, 'down', false, 0), PERSON.hands.tall.down[0]);
});

test('old looks, unknown types and children keep the body they had', () => {
  const old = personParts(p);
  assert.equal(lookOf(p).body, 'adult');
  assert.deepEqual(names(old.body), ['body']);
  assert.equal(old.dy, 0);
  assert.deepEqual(personParts({ ...p, bodyType: 'giant' }), old);
  assert.deepEqual(personParts({ ...p, bodyType: '' }), old);
  assert.equal(lookOf({ ...p, small: true, bodyType: 'broad' }).body, 'child');
});

test('Randomise gives a body type about half the time, always a real one', () => {
  let n = 7, typed = 0; const R = () => ((n = (n * 9301 + 49297) % 233280) / 233280);
  const face = { eyes: ['round'], brows: [], nose: [], mouth: [], face: [], marks: [], bodies: Object.keys(BODY_TYPES) };
  for (let i = 0; i < 400; i++) {
    const L = randomLook(R, ['short'], ['full'], face);
    assert.ok(L.bodyType === '' || BODY_TYPES[L.bodyType], L.bodyType);
    if (L.bodyType) typed++;
    assert.ok(LOOKS.skin.includes(L.skin));
  }
  assert.ok(typed > 120 && typed < 280, `${typed}`);
});
