// 180e2: patterns (stripes, check, dots) over a garment's own pixels, put on at the dye pots for a cloth.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { CLOTHES } from '../src/data/clothing.js';
import { PATTERNS, personParts } from '../src/data/people.js';
import { randomLook } from '../src/data/profile.js';
import { patternPiece, piecePattern, outfitPal, wear, PATTERN_COST } from '../src/systems/clothing.js';
import { freshFarm } from './setup.mjs';

const farm = () => { freshFarm(); emit('game:loaded'); return G.S; };
const base = { skin: '#c68a5e', hair: '#b5452f', shirt: '#3d7ab8', pants: '#2f3f5a' };
const pat = (look, band) => personParts(look).body.find(([b]) => b === band)?.[2];

test('each pattern marks some pixels of a frame and leaves others, the same in every frame', () => {
  for (const [k, p] of Object.entries(PATTERNS)) {
    let on = 0;
    for (let y = 0; y < 20; y++) for (let x = 0; x < 16; x++) if (p.at(x, y)) on++;
    assert.ok(on > 10 && on < 200, `${k}: ${on}`);
  }
});

test('a look draws its patterns on the shirt, the trousers and the jacket, and nowhere else', () => {
  const look = { ...base, shirtPattern: 'stripes', pantsPattern: 'check', jacket: 'vest', accPattern: 'dots' };
  assert.equal(pat(look, 'body|shirt'), 'stripes');
  assert.equal(pat(look, 'body|pants'), 'check');
  assert.equal(pat(look, 'outfit:vest|acc'), 'dots');
  assert.equal(pat(look, 'body|skin'), undefined);
  assert.equal(pat({ ...base, acc: '#6e5a46', jacket: 'coat', accPattern: 'check' }, 'outfit:coat|shirt'), 'check', 'a coat takes the jacket pattern');
  assert.deepEqual(personParts({ ...base, shirtPattern: 'tartan' }), personParts(base), 'unknown patterns draw plain');
  assert.ok(personParts(base).body.every((b) => b.length === 2), 'old looks unchanged');
});

test('the dye pots put a pattern on a shirt, jacket or trousers for a cloth; plain again is free', () => {
  const S = farm(); S.wardrobe.linen = true; S.wardrobe.beetscarf = true; S.bag.cloth = 0;
  assert.ok(!patternPiece('linen', 'check'), 'no cloth');
  S.bag.cloth = 2;
  assert.ok(patternPiece('linen', 'check'));
  assert.equal(S.bag.cloth, 2 - PATTERN_COST.cloth);
  assert.equal(piecePattern('linen'), 'check');
  assert.ok(!patternPiece('linen', 'check'), 'already');
  assert.ok(!patternPiece('beetscarf', 'dots'), 'not on an accessory');
  assert.ok(!patternPiece('cream', 'dots'), 'not owned');
  wear('shirt', 'linen');
  assert.equal(outfitPal(S.profile, S.outfit).shirtPattern, 'check');
  assert.ok(patternPiece('linen', ''));
  assert.equal(S.bag.cloth, 1, 'plain is free');
  assert.equal(piecePattern('linen'), '');
});

test('a patterned dress patterns the shirt as well; an old save has no patterns', () => {
  const S = farm(); S.wardrobe.sundress = true; S.bag.cloth = 1;
  patternPiece('sundress', 'stripes'); wear('pants', 'sundress');
  const pal = outfitPal(S.profile, S.outfit);
  assert.equal(pal.shirtPattern, 'stripes'); assert.equal(pal.shirt, CLOTHES.sundress.color);
  freshFarm({ patterns: undefined }); emit('game:loaded');
  assert.deepEqual(G.S.patterns, {});
});

test('Randomise sometimes patterns the shirt, always with a real pattern', () => {
  let n = 5, shirts = 0; const R = () => ((n = (n * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 400; i++) {
    const L = randomLook(R, ['short'], ['full'], { eyes: ['round'], brows: [], nose: [], mouth: [], face: [], marks: [], patterns: Object.keys(PATTERNS) });
    for (const k of ['shirtPattern', 'pantsPattern', 'accPattern']) assert.ok(L[k] === '' || PATTERNS[L[k]], `${k} ${L[k]}`);
    if (L.shirtPattern) shirts++;
  }
  assert.ok(shirts > 40 && shirts < 130, `${shirts}`);
});
