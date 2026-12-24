// 180e1: clothes in layers. A jacket slot over the shirt, garments in place of trousers (overalls, a dress, a skirt,
// shorts), the creator's starting garments, and old saves moving a worn cardigan to the jacket slot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { CLOTHES, SLOTS, DYEABLE } from '../src/data/clothing.js';
import { ITEMS } from '../src/data/items.js';
import { PERSON } from '../src/data/person.js';   // 183f: the sheet the game draws
import { OUTFITS, JACKETS, lookOf, personParts } from '../src/data/people.js';
import { randomLook, LOOKS } from '../src/data/profile.js';
import { MIGRATIONS } from '../src/core/migrations.js';
import { tailor, wear, outfitPal } from '../src/systems/clothing.js';
import { dressFor } from '../src/systems/wardrobe.js';
import { freshFarm } from './setup.mjs';

const farm = () => { freshFarm(); emit('game:loaded'); return G.S; };
const parts = (look) => [...new Set(personParts(look).body.map(([b]) => b.split('|')[0]))];
const base = { skin: '#c68a5e', hair: '#b5452f', shirt: '#3d7ab8', pants: '#2f3f5a' };

test('the jacket slot holds jackets, sewn and dyed like the rest; garments on the legs go in the trousers slot', () => {
  assert.ok(SLOTS.jacket && DYEABLE.includes('jacket'));
  for (const [k, c] of Object.entries(CLOTHES)) {
    if (c.slot === 'jacket') assert.ok(JACKETS.includes(c.style), `${k} is a jacket`);
    if (c.slot === 'pants' && c.style) assert.ok(PERSON.styles.outfit.includes(c.style) && !JACKETS.includes(c.style), `${k} is worn on the legs`);
    if (c.from) assert.ok(ITEMS[c.from], `${k} is sewn from an item`);
  }
  for (const s of ['vest', 'skirt', 'shorts']) assert.ok(OUTFITS[s] && PERSON.styles.outfit.includes(s), s);
});

test('a jacket is drawn over whatever is on the legs, in its own colour', () => {
  const S = farm();
  for (const k of ['waistcoat', 'skirt']) { S.bag.cloth = 1; S.bag[CLOTHES[k].from] = 1; assert.ok(tailor(CLOTHES[k].from), k); }
  assert.ok(!wear('shirt', 'waistcoat'), 'not as a shirt');
  assert.ok(wear('jacket', 'waistcoat') && wear('pants', 'skirt'));
  const pal = outfitPal(S.profile, S.outfit), L = lookOf(pal);
  assert.equal(L.jacket, 'vest'); assert.equal(L.outfit, 'skirt');
  assert.equal(pal.acc, CLOTHES.waistcoat.color); assert.equal(pal.pants, CLOTHES.skirt.color);
  const p = parts(pal);
  assert.ok(p.indexOf('outfit:vest') > p.indexOf('outfit:skirt'), 'the jacket over the skirt');
});

test('a dress colours the shirt as one piece; a coat takes its own colour, or the shirt colour on a neighbour', () => {
  const S = farm(); S.wardrobe.sundress = true; S.wardrobe.downcoat = true;
  wear('pants', 'sundress'); wear('jacket', 'downcoat');
  const pal = outfitPal(S.profile, S.outfit);
  assert.equal(pal.shirt, CLOTHES.sundress.color);
  assert.equal(Object.fromEntries(personParts(pal).body)['outfit:downcoat|acc'], CLOTHES.downcoat.color);   // 250: a drawing of its own
  assert.equal(Object.fromEntries(personParts({ ...base, jacket: 'coat', acc: '#6e5a46' }).body)['outfit:coat|shirt'], '#6e5a46', 'the creator\'s long coat');
  assert.equal(Object.fromEntries(personParts({ ...base, outfit: 'coat' }).body)['outfit:coat|shirt'], base.shirt, 'an old coat, as it was');
});

test('old looks: an apron, a coat or a cardigan as the outfit is worn as the jacket, drawn as before', () => {
  for (const o of ['apron', 'coat', 'cardigan']) {
    const L = lookOf({ ...base, outfit: o });
    assert.equal(L.jacket, o); assert.equal(L.outfit, null);
    assert.deepEqual(parts({ ...base, outfit: o }), ['body', `outfit:${o}`]);
  }
  assert.equal(lookOf({ ...base, outfit: 'dress', small: true }).jacket, null, 'a child wears neither');
});

test('a raincoat goes on in its own colour, even over an apron in another colour', () => {
  const def = { id: 'tavi', pal: { ...base, outfit: 'apron', acc: '#7a5a3a' } };   // tavi's rain gear is a raincoat
  const look = dressFor(def, 1, { weather: 'rain', outside: true, busy: false });
  assert.equal(lookOf(look).jacket, 'coat');
  assert.equal(Object.fromEntries(personParts(look).body)['outfit:coat|shirt'], '#d9b23a');
});

test('an old save wearing the cardigan as a shirt wears it as a jacket, on mannequins and in what neighbours saw', () => {
  const step = MIGRATIONS.find((m) => m.v === 20);
  const s = { outfit: { shirt: 'cardigan', pants: 'denim', hat: null }, talks: { wore: { outfit: { shirt: 'cardigan' } } },
    placed: { 'house:3,4': { kind: 'mannequin', outfit: { shirt: 'cardigan' } }, 'house:5,4': { kind: 'mannequin', outfit: { shirt: 'linen' } }, 'farm:1,1': { kind: 'chest' } } };
  step.run(s, s);
  assert.deepEqual(s.outfit, { shirt: null, jacket: 'cardigan', pants: 'denim', hat: null });
  assert.equal(s.talks.wore.outfit.jacket, 'cardigan');
  assert.equal(s.placed['house:3,4'].outfit.jacket, 'cardigan');
  assert.deepEqual(s.placed['house:5,4'].outfit, { shirt: 'linen' });
  step.run({}, {});   // a save with none of it
});

test('the creator and Randomise pick real garments and jacket colours', () => {
  let n = 11, jackets = 0; const R = () => ((n = (n * 9301 + 49297) % 233280) / 233280);
  const legs = Object.keys(OUTFITS).filter((k) => !JACKETS.includes(k));
  for (let i = 0; i < 400; i++) {
    const L = randomLook(R, ['short'], ['full'], { eyes: ['round'], brows: [], nose: [], mouth: [], face: [], marks: [], jackets: JACKETS, legs });
    assert.ok(L.jacket === '' || JACKETS.includes(L.jacket)); assert.ok(L.outfit === '' || legs.includes(L.outfit));
    assert.ok(LOOKS.acc.includes(L.acc));
    if (L.jacket) jackets++;
  }
  assert.ok(jackets > 60 && jackets < 150, `${jackets}`);
});
