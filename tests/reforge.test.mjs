// v403 (roadmap 128e): Corvin's bench: reforging one affix or all of them for cinder shards and gold, selling a
// carried piece, and what is refused (no affixes, too little to pay, a worn piece for sale).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { REFORGE, REFORGE_ALL, AFFIXES, SELL_RARITY } from '../src/data/affixes.js';
import { giveGear, equip, piece, carried } from '../src/systems/gear.js';
import { reforgeCost, reforgeAffix, reforgeAll, sellPrice, sellPiece } from '../src/systems/reforge.js';
import { freshFarm } from './setup.mjs';

const rare = () => giveGear('saber', { rarity: 'rare', level: 120, affixes: [{ id: 'might', attr: 'attackMult', op: 'addPct', value: 0.09 }, { id: 'keen', attr: 'critChance', op: 'flat', value: 0.06 }] });
const rich = () => { G.S.gold = 100000; G.S.bag.cinder = 1000; };

test('reforging one affix: paid in cinder and gold, drawn from the kind\'s pool, never a copy of another line, in the level\'s tier', () => {
  freshFarm(); rich(); const u = rare();
  for (let k = 0; k < 40; k++) {
    const a = reforgeAffix(u, 1);
    assert.ok(a && AFFIXES[a.id].kinds.includes('weapon'));
    assert.notEqual(a.id, 'might', 'not a copy of the other line');
    const [lo, hi] = AFFIXES[a.id].tiers[2];
    assert.ok(a.value >= Math.min(lo, hi) - 1e-9 && a.value <= Math.max(lo, hi) + 1e-9);
  }
  assert.equal(piece(u).affixes[0].id, 'might', 'the other line untouched');
  assert.equal(G.S.bag.cinder, 1000 - 40 * REFORGE.rare.cinder); assert.equal(G.S.gold, 100000 - 40 * REFORGE.rare.gold);
});

test('reforging all: the rarity\'s count anew, at twice the price; refused without the means or without affixes', () => {
  freshFarm(); rich(); const u = rare();
  assert.deepEqual(reforgeCost(u, true), { cinder: REFORGE.rare.cinder * REFORGE_ALL, gold: REFORGE.rare.gold * REFORGE_ALL });
  assert.ok(reforgeAll(u)); assert.equal(piece(u).affixes.length, 2);
  G.S.bag.cinder = 1; assert.equal(reforgeAffix(u, 0), null, 'too little cinder'); assert.ok(!reforgeAll(u));
  assert.equal(reforgeCost('oldblade'), null, 'a common piece has nothing to reforge');
});

test('selling a carried piece pays by kind, level and rarity, and forgets it; never a worn one', () => {
  freshFarm(); const u = rare(), g0 = G.S.gold;
  assert.equal(sellPrice(u), Math.round(((60 + 120 * 3) * SELL_RARITY.rare) / 5) * 5);
  G.S.forged[u] = { heartstone: 1 };
  const n = sellPiece(u);
  assert.equal(G.S.gold, g0 + n); assert.ok(!piece(u)); assert.ok(!G.S.forged[u], 'nothing kept for a piece sold');
  assert.equal(sellPiece('oldblade'), 0, 'worn');
  assert.ok(carried().every((x) => x !== u));
  const ring = giveGear('tidering'); assert.equal(sellPrice(ring), Math.round((150 + 3) / 5) * 5, 'a ring: half its Stardew price and its level');
});
