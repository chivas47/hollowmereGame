// 249: every shirt you can sew has a cut of its own, in the colour it is dyed, under whatever is worn over it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { CLOTHES } from '../src/data/clothing.js';
import { TOPS, BODY_TYPES, personLayers } from '../src/data/people.js';
import { DEFAULT_PROFILE } from '../src/data/profile.js';
import { PERSON } from '../src/data/person.js';
import { newState } from '../src/core/state.js';
import { outfitPal } from '../src/systems/clothing.js';
import { sleeveOf } from '../src/render/holding.js';

const SHIRTS = Object.entries(CLOTHES).filter(([, d]) => d.slot === 'shirt');
const bandsOf = (pal) => Object.fromEntries(personLayers(pal).map(([band, colour, pat]) => [band, { colour, pat }]));
const wearing = (outfit, dyes = {}, patterns = {}) => { G.S = newState(); Object.assign(G.S, { dyes, patterns }); return outfitPal(DEFAULT_PROFILE, outfit); };

test('every shirt is drawn in its own cut and colour, on every body', () => {
  assert.equal(new Set(SHIRTS.map(([, d]) => d.style)).size, SHIRTS.length, 'no two shirts look the same');
  assert.deepEqual(Object.keys(TOPS).sort(), [...PERSON.styles.top].sort(), 'the sheet and the list agree');
  for (const [k, d] of SHIRTS) for (const t of ['', ...Object.keys(BODY_TYPES)]) {
    const band = bandsOf({ ...wearing({ shirt: k }), bodyType: t })[`top:${d.style}${t ? `^${t}` : ''}|shirt`];
    assert.equal(band?.colour, d.color, `${k} ${t}`);
  }
});

test('dye and pattern take the cloth and leave the trims', () => {
  const b = bandsOf(wearing({ shirt: 'sailor' }, { sailor: '#a03050' }, { sailor: 'check' }));
  assert.deepEqual(b['top:sailor|shirt'], { colour: '#a03050', pat: 'check' });
  assert.deepEqual(b['top:sailor|ink'], { colour: null, pat: undefined });
});

test("the vest's sleeves are its undershirt's, also on a raised arm or one holding a tool", () => {
  const pal = wearing({ shirt: 'vest' }), b = bandsOf(pal);
  assert.equal(b['top:vest|sleeve'].colour, TOPS.vest.sleeve);
  assert.equal(b['reach|shirt'].colour, TOPS.vest.sleeve);
  assert.equal(sleeveOf(pal), TOPS.vest.sleeve);
  assert.equal(sleeveOf(wearing({ shirt: 'vest', jacket: 'cardigan' })), CLOTHES.cardigan.color, 'a cardigan covers them');
});

test('overalls and jackets go over a shirt; a dress and no shirt show none', () => {
  const order = personLayers(wearing({ shirt: 'sailor', pants: 'overalls', jacket: 'cardigan' })).map(([b]) => b.split('|')[0]);
  const at = (p) => order.indexOf(p);
  assert.ok(at('body') < at('top:sailor') && at('top:sailor') < at('outfit:overalls') && at('outfit:overalls') < at('outfit:cardigan'), order.join());
  for (const o of [{ shirt: 'sailor', pants: 'sundress' }, {}]) assert.ok(!personLayers(wearing(o)).some(([b]) => b.startsWith('top:')));
});

test('a raised arm wears the sleeve of what is on it, on every body', () => {
  const raised = (outfit, more = {}) => bandsOf({ ...wearing(outfit), ...more });
  assert.equal(raised({ shirt: 'sailor', jacket: 'cardigan' })['reach|shirt'].colour, CLOTHES.cardigan.color);
  assert.equal(raised({ shirt: 'sailor', jacket: 'downcoat' })['reach|shirt'].colour, CLOTHES.downcoat.color);
  assert.equal(raised({ shirt: 'sailor' })['reach|shirt'].colour, CLOTHES.sailor.color);
  for (const t of Object.keys(BODY_TYPES)) assert.ok(raised({ shirt: 'sailor' }, { bodyType: t })[`reach^${t}|shirt`], t);
  assert.ok(raised({ shirt: 'sailor' }, { sleeves: 'short' })['reach:short|skin'], 'short sleeves bare the wrist');
});
