// 232: the shelf in each neighbour's home that holds the latest gift they loved (systems/keepsakes.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { newState, merge } from '../src/core/state.js';
import { ITEMS } from '../src/data/items.js';
import { NPCS } from '../src/data/npcs.js';
import { inView, piecesOf } from '../src/data/interiors.js';
import { SHELVES, keep, shelfWords } from '../src/systems/keepsakes.js';
import { giftTier, giveGift } from '../src/systems/npcs.js';

test('every neighbour with a home you can visit has one shelf, which can be read; only Garrow and the Lamplighter have none', () => {
  assert.deepEqual(NPCS.map((d) => d.id).filter((id) => !SHELVES[id]).sort(), ['garrow', 'lamp']);
  const all = [...new Set(Object.values(SHELVES))].flatMap((at) => piecesOf(at).filter((p) => p.by).map((p) => ({ at, p })));
  assert.equal(all.length, new Set(all.map(({ p }) => p.by)).size);
  for (const { at, p } of all) assert.ok(inView(at, p.x, p.y).includes(p), p.by);
});

test('a gift goes on the shelf only when it is loved, the latest one stays, and it is mentioned once', () => {
  G.S = newState();
  const give = (item) => { const n = { id: 'ines', def: NPCS.find((d) => d.id === 'ines') }; G.S.bag[item] = 1; giveGift(n, item); return G.S.npcs.ines.shown; };
  assert.match(shelfWords('ines'), /empty/i);
  assert.equal(give(Object.keys(ITEMS).find((k) => giftTier(NPCS.find((d) => d.id === 'ines'), k) === 'liked')), null);
  assert.equal(give('pumpkin'), 'pumpkin');
  assert.match(shelfWords('ines'), /pumpkin you gave Ines/);
  assert.equal(give('honey'), 'honey');
  assert.equal(keep('ines', 'pumpkin', 'loved'), '');   // no longer the first
  assert.match(keep('wren', 'jar_tomato', 'loved'), /Fenn's Provisions/);
  keep('pell', 'bk_stars', 'loved');
  assert.doesNotMatch(shelfWords('pell'), /the the/i);   // a book whose name starts with The
  assert.equal(keep('garrow', 'sturgeon', 'loved'), '');
});

test('the shelf is saved; an older save starts with a gift it remembers they loved, and an unknown item goes', () => {
  const s = newState();
  s.npcs.ines.shown = 'honey';
  Object.assign(s.npcs.bram, { shown: 'nosuchthing', known: { radish: 'loved', pumpkin: 'liked' } });
  s.npcs.nell.known = { pumpkin: 'liked' };
  delete s.npcs.nell.shown;
  const back = merge(JSON.parse(JSON.stringify(s)));
  assert.deepEqual([back.npcs.ines.shown, back.npcs.bram.shown, back.npcs.nell.shown], ['honey', 'radish', null]);
});
