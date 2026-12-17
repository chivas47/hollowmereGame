// 180c: hair textures and lengths, more facial hair, and a second hair colour worked out from each style's pixels.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERSON } from '../src/data/person.js';   // 183f: the sheet the game draws
import { HAIR_STYLES, BEARDS, HAIR_TONES, lookOf, personParts, personLayers } from '../src/data/people.js';
import { randomLook, LOOKS } from '../src/data/profile.js';

test('every hair style, beard and second colour is on the sheet, and every one on the sheet is labelled', () => {
  assert.deepEqual([...PERSON.styles.hair].sort(), Object.keys(HAIR_STYLES).sort());
  assert.deepEqual([...PERSON.styles.beard].sort(), Object.keys(BEARDS).sort());
  assert.deepEqual([...PERSON.styles.tone].sort(), Object.keys(HAIR_TONES).sort());
  for (const k of ['wavy', 'coily', 'braids', 'locs', 'bob', 'buzz']) assert.ok(HAIR_STYLES[k], k);
  for (const h of PERSON.styles.hair) for (const t of PERSON.styles.tone) for (const hat of ['', '@hat'])
    assert.ok(PERSON.layers.includes(`tone:${h}${hat}~${t}|hair2`) || t === 'tips', `${h}${hat} ${t}`);   // tips can be empty on short styles
});

test('a second colour is drawn over its own style, trimmed under a hat, in the second colour (the hair colour if none)', () => {
  const p = { hair: '#b5452f', hairStyle: 'locs', hairTone: 'roots', hairColour2: '#d9a441' };
  const parts = [...new Set(personParts(p).head.map(([b]) => b.split('|')[0]))];
  assert.ok(parts.indexOf('tone:locs~roots') === parts.indexOf('hair:locs') + 1, 'right over the hair');
  assert.equal(Object.fromEntries(personLayers(p))['tone:locs~roots|hair2'], '#d9a441');
  const hat = [...new Set(personParts({ ...p, hat: '#fff' }).head.map(([b]) => b.split('|')[0]))];
  assert.ok(hat.includes('tone:locs@hat~roots') && hat.indexOf('hat:straw') > hat.indexOf('tone:locs@hat~roots'));
  assert.equal(Object.fromEntries(personLayers({ ...p, hairColour2: '' }))['tone:locs~roots|hair2'], '#b5452f');
  assert.equal(lookOf({ hairTone: 'rainbow' }).tone, null);
  assert.equal(lookOf({}).tone, null, 'old looks: one colour');
});

test('Randomise sometimes gives a second colour, always a real one', () => {
  let n = 3, toned = 0; const R = () => ((n = (n * 9301 + 49297) % 233280) / 233280);
  const face = { eyes: ['round'], brows: [], nose: [], mouth: [], face: [], marks: [], tones: Object.keys(HAIR_TONES) };
  for (let i = 0; i < 300; i++) {
    const L = randomLook(R, Object.keys(HAIR_STYLES), Object.keys(BEARDS), face);
    assert.ok(L.hairTone === '' || HAIR_TONES[L.hairTone]); assert.ok(LOOKS.hair.includes(L.hairColour2));
    if (L.hairTone) toned++;
  }
  assert.ok(toned > 20 && toned < 120, `${toned} of 300`);
});
