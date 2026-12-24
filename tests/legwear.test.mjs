// 252: trousers, overalls, skirt, shorts and dresses from Nuno's sheet: a drawing each, their colours, bare arms.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { CLOTHES } from '../src/data/clothing.js';
import { DRESSES, STARTER_LEGS, JACKETS, OUTFITS, BODY_TYPES, lookOf, personLayers } from '../src/data/people.js';
import { DEFAULT_PROFILE } from '../src/data/profile.js';
import { PERSON } from '../src/data/person.js';
import { newState } from '../src/core/state.js';
import { outfitPal } from '../src/systems/clothing.js';
import { sleeveOf } from '../src/render/holding.js';

const LEGS = Object.entries(CLOTHES).filter(([, d]) => d.slot === 'pants');
const bandsOf = (pal) => Object.fromEntries(personLayers(pal).map(([band, colour]) => [band, colour]));
const wearing = (outfit, dyes = {}, profile = DEFAULT_PROFILE) => { G.S = newState(); Object.assign(G.S, { dyes }); return outfitPal(profile, outfit); };

test('everything worn on the legs is drawn, in its colour, on every body', () => {
  for (const [k, d] of LEGS) for (const t of ['', ...Object.keys(BODY_TYPES)]) {
    const layer = DRESSES.includes(d.style) ? 'shirt' : 'pants';
    assert.equal(bandsOf({ ...wearing({ pants: k }), bodyType: t })[`outfit:${d.style}${t ? `^${t}` : ''}|${layer}`], d.color, `${k} ${t}`);
  }
  assert.notEqual(CLOTHES.sundress.style, CLOTHES.ribbondress.style, 'the two dresses are two dresses');
});

test('a shirt hangs over trousers and is tucked into a skirt or overalls', () => {
  const at = (pants, part) => personLayers(wearing({ shirt: 'jumper', pants })).findIndex(([b]) => b.startsWith(part));
  assert.ok(at('canvas', 'outfit:trousers') < at('canvas', 'top:jumper'));
  for (const k of ['skirt', 'overalls']) assert.ok(at(k, `outfit:${k}`) > at(k, 'top:jumper'), k);
});

test('a dress replaces the shirt and bares the arms, raised or holding a tool, unless a jacket covers them', () => {
  for (const k of ['sundress', 'ribbondress']) {
    const pal = wearing({ shirt: 'sailor', pants: k });
    assert.equal(lookOf(pal).top, null, k);
    assert.equal(bandsOf(pal)['reach|shirt'], pal.skin, k);
    assert.equal(sleeveOf(pal), pal.skin, k);
    assert.equal(sleeveOf(wearing({ pants: k, jacket: 'cardigan' })), CLOTHES.cardigan.color, k);
  }
});

test("dye takes the ribbon dress and leaves its ribbon", () => {
  const b = bandsOf(wearing({ pants: 'ribbondress' }, { ribbondress: '#3060a0' }));
  assert.equal(b['outfit:ribbondress|shirt'], '#3060a0');
  assert.equal(b['outfit:ribbondress|ink'], null);
});

test("trousers you put on replace the creator's overalls", () => {
  const farmer = { ...DEFAULT_PROFILE, look: { ...DEFAULT_PROFILE.look, outfit: 'overalls' } };
  assert.equal(wearing({}, {}, farmer).outfit, 'overalls');
  assert.equal(wearing({ pants: 'canvas' }, {}, farmer).outfit, 'trousers');
});

test('the farmer creator offers the same four, all of them drawn', () => {
  assert.deepEqual(STARTER_LEGS, ['dress', 'overalls', 'skirt', 'shorts']);
  for (const o of Object.keys(OUTFITS)) assert.ok(PERSON.styles.outfit.includes(o), o);
  assert.ok(STARTER_LEGS.every((k) => !JACKETS.includes(k)));
});
