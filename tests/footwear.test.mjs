// 265: shoes from Nuno's sheet: a pair each in its own cut and colour, over trousers and under a dress, on every body.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { CLOTHES } from '../src/data/clothing.js';
import { BODY_TYPES, FOOTWEAR, personLayers } from '../src/data/people.js';
import { DEFAULT_PROFILE } from '../src/data/profile.js';
import { PERSON } from '../src/data/person.js';
import { newState } from '../src/core/state.js';
import { outfitPal } from '../src/systems/clothing.js';

const SHOES = Object.entries(CLOTHES).filter(([, d]) => d.slot === 'shoes');
const wearing = (outfit) => { G.S = newState(); return outfitPal(DEFAULT_PROFILE, { hat: null, ...outfit }); };
const at = (pal, part) => personLayers(pal).findIndex(([b]) => b.startsWith(part));

test('every pair has a cut and a colour of its own, drawn on every body', () => {
  assert.deepEqual(SHOES.map(([, d]) => d.style).sort(), [...FOOTWEAR].sort());
  assert.deepEqual([...PERSON.styles.shoes].sort(), [...FOOTWEAR].sort());
  assert.equal(new Set(SHOES.map(([, d]) => d.color)).size, SHOES.length, 'no two pairs share a colour');
  for (const [k, d] of SHOES) for (const t of ['', ...Object.keys(BODY_TYPES)]) {
    const b = Object.fromEntries(personLayers({ ...wearing({ shoes: k }), bodyType: t }).map(([band, colour]) => [band, colour]));
    assert.equal(b[`shoes:${d.style}${t ? `^${t}` : ''}|shoes`], d.color, `${k} ${t}`);
  }
});

test('boots go over trousers, overalls and shins; a dress falls over them', () => {
  for (const pants of ['canvas', 'overalls', 'skirt', 'shorts']) { const p = wearing({ shoes: 'fieldboots', pants }); assert.ok(at(p, 'shoes:') > at(p, 'outfit:'), pants); }
  for (const pants of ['sundress', 'ribbondress']) { const p = wearing({ shoes: 'fieldboots', pants }); assert.ok(at(p, 'shoes:') >= 0 && at(p, 'shoes:') < at(p, 'outfit:'), pants); }
});

test('sandals show the skin; barefoot in the wardrobe, a child and an old look keep the plain shoes', () => {
  const p = wearing({ shoes: 'sandals' });
  assert.ok(personLayers(p).some(([b, c]) => b === 'shoes:sandals|skin' && c === p.skin));
  for (const q of [wearing({ shoes: null }), { ...p, small: true }, { ...p, footwear: 'clogs' }]) assert.equal(at(q, 'shoes:'), -1);
});
