// 253: hats from Nuno's sheets: a drawing each, in its colours, over the hair or trimming it, and held on in wind.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { CLOTHES } from '../src/data/clothing.js';
import { NPCS } from '../src/data/npcs.js';
import { WARDROBE, WIND_HATS } from '../src/data/wardrobe.js';
import { OPEN_HATS, personLayers } from '../src/data/people.js';
import { DEFAULT_PROFILE } from '../src/data/profile.js';
import { PERSON } from '../src/data/person.js';
import { newState } from '../src/core/state.js';
import { outfitPal } from '../src/systems/clothing.js';

const HATS = Object.entries(CLOTHES).filter(([, d]) => d.slot === 'hat');
const wearing = (hat) => { G.S = newState(); return outfitPal(DEFAULT_PROFILE, { hat }); };

test('every hat you can own has a drawing of its own, in its two colours', () => {
  assert.equal(new Set(HATS.map(([, d]) => d.style)).size, HATS.length);
  for (const [k, d] of HATS) {
    const b = Object.fromEntries(personLayers(wearing(k)).map(([band, colour]) => [band, colour]));
    assert.equal(b[`hat:${d.style}|hat`], d.color, k);
    assert.equal(b[`hat:${d.style}|band`], d.band, k);
  }
});

test('a hat covers the crown of the hair, a wreath sits on it', () => {
  for (const [k, d] of HATS) {
    const open = OPEN_HATS.includes(d.style);
    assert.equal(PERSON.openHats.includes(d.style), open, k);
    assert.equal(personLayers(wearing(k)).some(([b]) => /^hair:\w+@hat\|/.test(b)), !open, k);
  }
  assert.ok(OPEN_HATS.includes(CLOTHES.eggwreath.style) && OPEN_HATS.includes(CLOTHES.garland.style));
});

test('the whole hat is on the sheet, the tall ones included', () => {
  for (const [k, d] of HATS) assert.ok(PERSON.anchors.crowns[`hat:${d.style}`] > -PERSON.h, k);   // a row to spare above it
});

test('a brim is held on in strong wind, a helm or a wrap is not', () => {
  for (const k of ['straw', 'ranger', 'fishhat', 'islandhat', 'dealerhat', 'bucket']) assert.ok(WIND_HATS.includes(CLOTHES[k].style), k);
  for (const k of ['hornhelm', 'crestedhelm', 'sablemask', 'bonemask', 'veilhat', 'beanie']) assert.ok(!WIND_HATS.includes(CLOTHES[k].style), k);
});

test("the neighbours' hats are all on the sheet", () => {
  for (const n of Object.values(NPCS)) for (const w of [{}, ...Object.values(WARDROBE[n.id] || {})]) {
    const p = { ...n.pal, ...w };
    if (p.hat) assert.ok(PERSON.styles.hat.includes(p.hatStyle || 'straw'), `${n.id} ${p.hatStyle}`);
  }
});

test('the desert veil fits the head, with every hairstyle tucked inside it', () => {
  for (const hairStyle of ['long', 'curly', 'ponytail', 'bald']) {
    const hair = personLayers({ ...wearing('veilhat'), hairStyle }).map(([b]) => b).filter((b) => b.startsWith('hair:'));
    assert.ok(hair.every((b) => b.startsWith(`hair:${hairStyle === 'bald' ? 'bald' : 'short'}@hat`)), `${hairStyle}: ${hair}`);
  }
});
