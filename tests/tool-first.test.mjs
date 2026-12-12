// A soil tool held over tilled soil is used even when someone stands there, and a weapon picks up forage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { newState } from '../src/core/state.js';
import { runInteractions } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { pos } from '../src/systems/pets.js';
import { tendsSoil } from '../src/systems/world.js';
import '../src/systems/farming.js';
import '../src/systems/forage.js';
import '../src/systems/monsters.js';

const grass = () => { const g = MAPS.farm.grid; for (let y = 5; y < g.length; y++) for (let x = 5; x < g[0].length; x++) if (g[y][x] === 'g') return { tx: x, ty: y }; };
const fresh = () => { G.S = newState(); G.S.map = 'farm'; G.S.pet = { kind: 'cat', name: 'Miso', friend: 0, patDay: 0, bowlDay: 0, hat: null, hats: [] }; G.S.day = 3; };
const petOn = ({ tx, ty }) => Object.assign(pos, { x: tx * 16 + 8, y: ty * 16 + 12, tx, ty, moving: false });

test('the can on tilled soil waters under the pet instead of patting it', () => {
  fresh(); const t = grass(); petOn(t); G.S.soil[`${t.tx},${t.ty}`] = { w: false, crop: null };
  const e = G.S.energy, ctx = { ...t, tile: 'g', mapId: 'farm', item: 'can' };
  assert.ok(tendsSoil(ctx));
  assert.ok(runInteractions(ctx));
  assert.equal(G.S.pet.patDay, 0, 'not patted');
  assert.ok(G.S.energy < e, 'the can was used');
});

test('on grass, or with no soil tool in hand, the pet is still patted', () => {
  fresh(); const t = grass(); petOn(t);
  runInteractions({ ...t, tile: 'g', mapId: 'farm', item: 'hoe' });
  assert.equal(G.S.pet.patDay, 3, 'the hoe on grass pats');
  fresh(); petOn(t); G.S.soil[`${t.tx},${t.ty}`] = { w: false, crop: null };
  assert.ok(!tendsSoil({ ...t, tile: 'g', mapId: 'farm', item: 'sword' }));
  runInteractions({ ...t, tile: 'g', mapId: 'farm', item: 'sword' });
  assert.equal(G.S.pet.patDay, 3, 'a weapon on tilled soil pats');
});

test('a weapon in hand picks up forage instead of swinging', () => {
  fresh(); G.S.map = 'wilds'; G.S.forage = [{ x: 4, y: 4, type: 'leek' }];
  const before = G.S.bag.leek || 0;
  assert.ok(runInteractions({ tx: 4, ty: 4, tile: 'g', mapId: 'wilds', item: 'sword' }));
  assert.equal(G.S.forage.length, 0);
  assert.ok(G.S.bag.leek > before, 'picked up');
});
