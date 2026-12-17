// 180e3: glasses styles, earrings and necklaces: part of the look, picked in the creator and changed in the wardrobe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { PERSON } from '../src/data/person.js';   // 183f: the sheet the game draws
import { GLASSES, EARRINGS, NECKLACES, JEWEL, EXTRAS, lookOf, personParts } from '../src/data/people.js';
import { randomLook, LOOKS, DEFAULT_PROFILE } from '../src/data/profile.js';
import { adorn } from '../src/systems/clothing.js';
import { freshFarm } from './setup.mjs';

const base = { skin: '#c68a5e', hair: '#b5452f', shirt: '#3d7ab8', pants: '#2f3f5a' };
const head = (look) => personParts(look).head.map(([b]) => b.split('|')[0]);

test('every glasses style, earring and necklace is on the sheet, and every extra and jewel there is labelled', () => {
  for (const [, extra] of Object.values(GLASSES)) assert.ok(PERSON.styles.extra.includes(extra), extra);
  assert.deepEqual([...PERSON.styles.extra].sort(), Object.keys(EXTRAS).sort());
  assert.deepEqual([...PERSON.styles.jewel].sort(), [...Object.keys(EARRINGS), ...Object.keys(NECKLACES)].sort());
});

test('old looks: glasses: true are the round ones; no jewellery unless named', () => {
  assert.deepEqual(lookOf({ ...base, glasses: true }).extras, ['glasses']);
  assert.deepEqual(lookOf({ ...base, glasses: 'round' }).extras, ['glasses']);
  assert.deepEqual(lookOf({ ...base, glasses: 'sun' }).extras, ['sunglasses']);
  assert.deepEqual(lookOf({ ...base, glasses: 'goggles' }).extras, []);
  assert.deepEqual(lookOf(base).jewels, []);
  assert.deepEqual(lookOf({ ...base, earrings: 'chain', necklace: 'studs' }).jewels, [], 'an earring is not a necklace');
});

test('jewellery is drawn in its colour (gold if none), over the beard and under glasses and hat', () => {
  const look = { ...base, beard: 'full', earrings: 'hoops', necklace: 'pendant', glasses: 'square', hat: '#d9a441' };
  const h = head(look);
  assert.ok(h.indexOf('beard:full') < h.indexOf('jewel:pendant') && h.indexOf('jewel:pendant') < h.indexOf('jewel:hoops'));
  assert.ok(h.indexOf('jewel:hoops') < h.indexOf('extra:glasses-square') && h.indexOf('extra:glasses-square') < h.indexOf('hat:straw'));
  assert.equal(Object.fromEntries(personParts(look).head)['jewel:hoops|jewel'], JEWEL);
  assert.equal(Object.fromEntries(personParts({ ...look, jewelColour: '#c8ccd4' }).head)['jewel:hoops|jewel'], '#c8ccd4');
});

test('the wardrobe changes glasses and jewellery for free, and only to real ones', () => {
  freshFarm(); emit('game:loaded');
  G.S.profile = structuredClone(DEFAULT_PROFILE);
  const L = G.S.profile.look, gold = G.S.gold;
  assert.ok(adorn('earrings', 'drops') && L.earrings === 'drops');
  assert.ok(adorn('glasses', 'monocle') && L.glasses === 'monocle');
  assert.ok(adorn('glasses', '') && L.glasses === false);
  assert.ok(adorn('jewelColour', LOOKS.jewelColour[1]));
  assert.ok(!adorn('necklace', 'crown'));
  assert.ok(!adorn('jewelColour', '#123456'));
  assert.ok(!adorn('hairStyle', 'bald'), 'only glasses and jewellery');
  assert.equal(G.S.gold, gold);
});

test('Randomise gives earrings about one time in four, in a real colour', () => {
  let n = 3, ears = 0; const R = () => ((n = (n * 9301 + 49297) % 233280) / 233280);
  const face = { eyes: ['round'], brows: [], nose: [], mouth: [], face: [], marks: [], glasses: Object.keys(GLASSES), earrings: Object.keys(EARRINGS), necklaces: Object.keys(NECKLACES) };
  for (let i = 0; i < 400; i++) {
    const look = randomLook(R, ['short'], ['full'], face);
    assert.ok(look.glasses === false || GLASSES[look.glasses]);
    assert.ok(look.earrings === '' || EARRINGS[look.earrings]); assert.ok(look.necklace === '' || NECKLACES[look.necklace]);
    assert.ok(LOOKS.jewelColour.includes(look.jewelColour));
    if (look.earrings) ears++;
  }
  assert.ok(ears > 60 && ears < 150, `${ears}`);
});
