// 251: the jackets are drawn from Nuno's sheet: a cut each, their own sleeves or the shirt's, pale cloth shaded pale.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { CLOTHES } from '../src/data/clothing.js';
import { JACKETS, STARTER_JACKETS, BODY_TYPES, TOPS, personLayers } from '../src/data/people.js';
import { DEFAULT_PROFILE } from '../src/data/profile.js';
import { PERSON } from '../src/data/person.js';
import { newState } from '../src/core/state.js';
import { outfitPal } from '../src/systems/clothing.js';
import { sleeveOf } from '../src/render/holding.js';
import { gradient } from '../src/render/ramp.js';

const SEWN = Object.entries(CLOTHES).filter(([, d]) => d.slot === 'jacket');
const bandsOf = (pal) => Object.fromEntries(personLayers(pal).map(([band, colour]) => [band, colour]));
const wearing = (outfit, dyes = {}) => { G.S = newState(); Object.assign(G.S, { dyes }); return outfitPal(DEFAULT_PROFILE, outfit); };

test('every jacket is drawn in its own cut and colour, on every body', () => {
  assert.equal(new Set(SEWN.map(([, d]) => d.style)).size, SEWN.length, 'no two jackets look the same');
  for (const [k, d] of SEWN) for (const t of ['', ...Object.keys(BODY_TYPES)]) {
    assert.ok(JACKETS.includes(d.style), k);
    assert.equal(bandsOf({ ...wearing({ jacket: k }), bodyType: t })[`outfit:${d.style}${t ? `^${t}` : ''}|acc`], d.color, `${k} ${t}`);
  }
});

test('dye takes the Frostlight coat and leaves its fur', () => {
  const b = bandsOf(wearing({ jacket: 'frostcoat' }, { frostcoat: '#a03050' }));
  assert.equal(b['outfit:frostcoat|acc'], '#a03050');
  assert.equal(b['outfit:frostcoat|ink'], null);
});

test('a raised arm and one holding a tool wear the jacket sleeve, or the shirt sleeve under an apron or a waistcoat', () => {
  for (const [k, sleeve] of [['cardigan', 'cardigan'], ['downcoat', 'downcoat'], ['frostcoat', 'frostcoat'], ['workapron', 'sailor'], ['waistcoat', 'sailor']]) {
    const pal = wearing({ shirt: 'sailor', jacket: k });
    assert.equal(bandsOf(pal)['reach|shirt'], CLOTHES[sleeve].color, `${k} raised`);
    assert.equal(sleeveOf(pal), CLOTHES[sleeve].color, `${k} holding`);
  }
  assert.equal(sleeveOf(wearing({ shirt: 'vest', jacket: 'workapron' })), TOPS.vest.sleeve);
});

test('the farmer creator does not hand out the coats you sew or buy', () => {
  assert.deepEqual(STARTER_JACKETS, ['cardigan', 'coat', 'apron', 'vest']);
  for (const j of JACKETS) assert.ok(PERSON.styles.outfit.includes(j), j);
});

test('a cream cardigan is not shaded orange', () => {
  const spread = (soft) => { const g = gradient(CLOTHES.cardigan.color, soft), [r, , b] = g.slice(80 * 3, 80 * 3 + 3); return r - b; };
  const n = parseInt(CLOTHES.cardigan.color.slice(1), 16), own = (n >> 16) - (n & 255);
  assert.ok(spread(true) <= own + 6, `soft ${spread(true)} against ${own}`);
  assert.ok(spread(false) > own + 6, 'the shading cloth had before');
});
