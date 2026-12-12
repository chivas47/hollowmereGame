// 180a: the creator's palettes and Randomise.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOOKS, DEFAULT_PROFILE, randomLook } from '../src/data/profile.js';
import { HAIR_STYLES, BEARDS, lookOf } from '../src/data/people.js';
import { merge } from '../src/core/state.js';

test('the wider palettes keep the old colours first, in order, and repeat none', () => {
  const old = { skin: ['#f0c8a0', '#e0ac7e', '#c68a5e', '#9a6640', '#6e4428'], hair: ['#5a3a22', '#2b211a', '#d9a441', '#b5452f', '#cfcac2', '#6a8fb5'],
    shirt: ['#3d7ab8', '#b5452f', '#5d7a4a', '#e2a33a', '#8a5aa8', '#e8e0d0'], pants: ['#4a3b2e', '#2f3f5a', '#5a5048', '#6e4626'] };
  for (const [k, v] of Object.entries(old)) assert.deepEqual(LOOKS[k].slice(0, v.length), v, k);
  for (const [k, v] of Object.entries(LOOKS)) { assert.equal(new Set(v).size, v.length, `${k} repeats none`); assert.ok(v.every((c) => /^#[0-9a-f]{6}$/.test(c)), k); }
  assert.ok(LOOKS.skin.length >= 10 && LOOKS.hair.length >= 14);
  assert.equal(DEFAULT_PROFILE.look.shoes, '#2b211a', 'the shoes everyone always had');
});

test('an old profile without shoes gets the old dark shoes', () => {
  assert.equal(merge({ profile: { name: 'Ada', look: { skin: '#f0c8a0', hair: '#5a3a22', shirt: '#3d7ab8', pants: '#4a3b2e' } } }).profile.look.shoes, '#2b211a');
});

test('Randomise picks only from the palettes and the sheet, and never a hat', () => {
  let n = 0; const R = () => ((n = (n * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 300; i++) {
    const L = randomLook(R, Object.keys(HAIR_STYLES), Object.keys(BEARDS));
    for (const k of ['skin', 'hair', 'shirt', 'pants', 'shoes']) assert.ok(LOOKS[k].includes(L[k]), k);
    assert.ok(HAIR_STYLES[L.hairStyle]); assert.ok(L.beard === false || BEARDS[L.beard]);
    assert.equal(L.long, L.hairStyle === 'long');
    assert.equal(lookOf(L).hat, null);
  }
});
