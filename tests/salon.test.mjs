// 180i: Esme's mirror, 500g a visit; festival looks sold once at their stalls; only the new hairstyles are locked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { DEFAULT_PROFILE } from '../src/data/profile.js';
import { HAIR_STYLES } from '../src/data/people.js';
import { CLOTHES } from '../src/data/clothing.js';
import { FESTIVALS } from '../src/data/festivals.js';
import { SALON, LOCKED_HAIR } from '../src/data/salon.js';
import { piecesOf, PIECES } from '../src/data/interiors.js';
import { hairOpen, startingHair, keepLook, sameLook } from '../src/systems/salon.js';
import { buyStall, stallOwned } from '../src/systems/festivals.js';
import { freshFarm } from './setup.mjs';

const farm = (gold = 5000) => { freshFarm(); G.S.profile = structuredClone(DEFAULT_PROFILE); G.S.gold = gold; emit('game:loaded'); return G.S; };
const on = (key) => { const f = FESTIVALS.find((x) => x.key === key), season = ['Spring', 'Summer', 'Autumn', 'Winter'].indexOf(f.season);
  Object.assign(G.S, { day: season * 28 + f.day, time: (f.hours?.from || 10 * 60) + 30 }); return f; };

test('only the new hairstyles are locked; every style a farm could pick before stays open', () => {
  const S = farm();
  assert.deepEqual(LOCKED_HAIR.filter((k) => !HAIR_STYLES[k]), [], 'locked styles exist');
  assert.ok(['short', 'long', 'bun', 'ponytail', 'curly', 'crop', 'bald', 'wavy', 'coily', 'braids', 'locs', 'bob', 'buzz'].every((k) => hairOpen(k, S) && startingHair().includes(k)));
  for (const k of LOCKED_HAIR) { assert.ok(!hairOpen(k, S)); assert.ok(!startingHair().includes(k), 'not on the new game screen'); }
  S.looksOwned.push('hair:pigtails');
  assert.ok(hairOpen('pigtails', S) && !hairOpen('swept', S), 'the card opens its own style');
});

test('the mirror: a change costs 500g a visit, no change is free, a locked style needs its card', () => {
  const S = farm(1200), look = structuredClone(S.profile.look);
  assert.equal(keepLook(S, look), 'same'); assert.equal(S.gold, 1200, 'no change, no charge');
  assert.equal(keepLook(S, { ...look, hairStyle: 'wavy', hair: '#2b211a', eyes: 'wide', bodyType: 'tall' }), 'done');
  assert.equal(S.gold, 1200 - SALON.cost); assert.equal(S.profile.look.hairStyle, 'wavy'); assert.equal(S.profile.look.bodyType, 'tall');
  assert.equal(keepLook(S, { ...S.profile.look, hairStyle: 'swept' }), 'locked'); assert.equal(S.profile.look.hairStyle, 'wavy');
  S.looksOwned.push('hair:swept');
  assert.equal(keepLook(S, { ...S.profile.look, hairStyle: 'swept' }), 'done');
  assert.equal(S.gold, 1200 - 2 * SALON.cost);
  assert.equal(keepLook(S, { ...S.profile.look, hair: '#ffffff' }), 'poor', 'not enough gold'); assert.equal(S.profile.look.hairStyle, 'swept');
  assert.ok(sameLook({ a: 1 }, { a: 1 }) && !sameLook({ a: 1 }, { a: 2 }));
});

test('Esme\'s cottage has the mirror on a wall', () => {
  const m = piecesOf('esme').find((p) => p.salon);
  assert.ok(m && m.k === 'mirror' && PIECES.mirror.wall);
});

test('festival stalls sell the looks once each, for 1,000g', () => {
  const S = farm(5000);
  on('blossom');
  assert.ok(buyStall('card_pigtails')); assert.ok(S.looksOwned.includes('hair:pigtails')); assert.equal(S.gold, 4000);
  assert.ok(!buyStall('card_pigtails'), 'once'); assert.equal(S.gold, 4000);
  on('ribbondance');
  assert.ok(buyStall('ribbondress')); assert.ok(S.wardrobe.ribbondress);
  assert.ok(stallOwned(FESTIVALS.find((f) => f.key === 'ribbondance').stall[0], S));
  const looks = FESTIVALS.flatMap((f) => (f.stall || []).filter((it) => it.style || it.wear));
  assert.equal(looks.length, 6);
  for (const it of looks) {
    assert.equal(it.cost, 1000, it.key);
    if (it.wear) assert.ok(CLOTHES[it.wear]?.found, `${it.wear}: a found piece, never sewn`);
    if (it.style) assert.ok(LOCKED_HAIR.includes(it.style.split(':')[1]), it.style);
  }
  S.looksOwned.push('nonsense', 'hair:pigtails'); emit('game:loaded');
  assert.deepEqual(S.looksOwned, ['hair:pigtails'], 'a save holds only real cards, once each');
});
