// 180f: saved outfits, worn in one go, and an outfit put on at the first morning of a season.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { DEFAULT_PROFILE } from '../src/data/profile.js';
import { FURNITURE } from '../src/data/furniture.js';
import { OUTFIT_SLOTS, saveOutfit, wearOutfit, renameOutfit, forgetOutfit, setSeasonOutfit, cleanOutfits } from '../src/systems/outfits.js';
import { wear } from '../src/systems/clothing.js';
import { freshFarm } from './setup.mjs';

const farm = (fields = {}) => {
  freshFarm(fields); G.S.profile = structuredClone(DEFAULT_PROFILE); emit('game:loaded');
  Object.assign(G.S.wardrobe, { linen: true, cardigan: true, skirt: true, cap: true });
  return G.S;
};

test('save what you have on, change, and put it all back on, glasses and jewellery too', () => {
  const S = farm();
  wear('shirt', 'linen'); wear('jacket', 'cardigan'); wear('hat', 'cap'); Object.assign(S.profile.look, { earrings: 'hoops', glasses: 'sun' });
  assert.ok(saveOutfit(0, 'Market day'));
  wear('shirt', null); wear('jacket', null); wear('pants', 'skirt'); wear('hat', null); Object.assign(S.profile.look, { earrings: '', glasses: false });
  assert.ok(wearOutfit(0));
  assert.deepEqual([S.outfit.shirt, S.outfit.jacket, S.outfit.pants, S.outfit.hat], ['linen', 'cardigan', null, 'cap']);
  assert.equal(S.profile.look.earrings, 'hoops'); assert.equal(S.profile.look.glasses, 'sun');
  assert.equal(S.outfits[0].name, 'Market day');
  assert.ok(!saveOutfit(OUTFIT_SLOTS), 'only so many');
  assert.ok(!wearOutfit(1), 'an empty slot');
});

test('a piece no longer in the wardrobe leaves its slot as it is', () => {
  const S = farm();
  wear('shirt', 'linen'); saveOutfit(2);
  delete S.wardrobe.linen; S.outfit.shirt = null;
  wearOutfit(2);
  assert.equal(S.outfit.shirt, null);
});

test('rename and forget; forgetting one clears the seasons that used it', () => {
  const S = farm();
  saveOutfit(1);
  assert.equal(S.outfits[1].name, 'Outfit 2');
  assert.ok(renameOutfit(1, '  Snow day  ')); assert.equal(S.outfits[1].name, 'Snow day');
  assert.ok(!renameOutfit(1, '   '));
  assert.ok(setSeasonOutfit('Winter', 1)); assert.equal(S.seasonOutfits.Winter, 1);
  assert.ok(!setSeasonOutfit('Monsoon', 1)); assert.ok(!setSeasonOutfit('Spring', 4), 'no outfit there');
  assert.ok(forgetOutfit(1));
  assert.equal(S.outfits[1], null); assert.equal(S.seasonOutfits.Winter, undefined);
});

test('the first morning of a season puts on that season\'s outfit', () => {
  const S = farm();
  wear('jacket', 'cardigan'); saveOutfit(3, 'Knits'); setSeasonOutfit('Summer', 3);
  wear('jacket', null);
  emit('season:changed', { from: 'Spring', to: 'Autumn' });
  assert.equal(S.outfit.jacket, null, 'not this season');
  emit('season:changed', { from: 'Spring', to: 'Summer' });
  assert.equal(S.outfit.jacket, 'cardigan');
});

test('old and broken saves load with empty slots, and a wardrobe opens them', () => {
  const S = farm({ outfits: undefined, seasonOutfits: undefined });
  assert.equal(S.outfits.length, OUTFIT_SLOTS); assert.ok(S.outfits.every((o) => o === null)); assert.deepEqual(S.seasonOutfits, {});
  S.outfits = [{ name: 'x'.repeat(50), pieces: { shirt: 'linen', pants: 'boots', hat: 'nope' }, adorn: { earrings: 'studs', hairStyle: 'bald' } }, 'junk'];
  S.seasonOutfits = { Spring: 0, Summer: 1, Monsoon: 0 };
  cleanOutfits(S);
  assert.equal(S.outfits[0].name.length, 20);
  assert.equal(S.outfits[0].pieces.shirt, 'linen'); assert.equal(S.outfits[0].pieces.pants, null, 'boots are not trousers'); assert.equal(S.outfits[0].pieces.hat, null);
  assert.deepEqual(S.outfits[0].adorn, { earrings: 'studs' });
  assert.equal(S.outfits[1], null);
  assert.deepEqual(S.seasonOutfits, { Spring: 0 });
  assert.ok(Object.values(FURNITURE).filter((f) => f.shape === 'wardrobe').every((f) => f.station === 'outfits'));
});
