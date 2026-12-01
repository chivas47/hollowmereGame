// v399 (roadmap 128c): what the equipment screen reads: a piece's card (name, type, base stats, specials), the
// comparison with what is worn, and critical hits from one formula the swing uses too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { WEAPONS, RINGS } from '../src/data/weapons.js';
import { CLOTHES } from '../src/data/clothing.js';
import { giveGear, equip, describePiece, compareWith, critChance, critPower } from '../src/systems/gear.js';
import { armor } from '../src/systems/health.js';
import { freshFarm } from './setup.mjs';

test('a weapon card: its tiered name, one- or two-handed, damage; a ring and boots say what they do', () => {
  freshFarm();
  const d = describePiece('oldblade');
  assert.equal(d.name, WEAPONS.oldblade.name); assert.equal(d.type, 'One-handed sword'); assert.equal(d.rarityName, 'Common');
  assert.ok(d.lines.some((l) => l.text === `${WEAPONS.oldblade.damage} damage`));
  assert.equal(describePiece(giveGear('mallet')).type, 'Two-handed hammer');
  assert.ok(describePiece(giveGear('tidering')).lines.some((l) => l.kind === 'special' && l.text === RINGS.tidering.desc));
  assert.ok(describePiece(giveGear('ironboots')).lines.some((l) => l.text === `+${CLOTHES.ironboots.def} Defense`));
});

test('the comparison: against the worn piece of that slot; none for an empty slot or the piece worn', () => {
  freshFarm();
  const saber = giveGear('saber');
  assert.deepEqual(compareWith(saber), { against: WEAPONS.oldblade.name, changes: [{ label: 'damage', delta: WEAPONS.saber.damage - WEAPONS.oldblade.damage, better: true, pct: false }] });
  assert.equal(compareWith('oldblade'), null, 'the piece worn');
  const boots = giveGear('fieldboots');
  assert.equal(compareWith(boots), null, 'nothing worn there yet');
  equip(boots);
  const c = compareWith(giveGear('sandals'));
  assert.deepEqual(c.changes, [{ label: 'defense', delta: CLOTHES.sandals.def - CLOTHES.fieldboots.def, better: false, pct: false }]);
});

test('critical hits and armor: the screen and the fight read the same numbers', () => {
  freshFarm();
  assert.equal(critChance(), 0); assert.equal(critPower(), 2);
  equip(giveGear('tidering')); equip(giveGear('mossring'));
  assert.ok(Math.abs(critChance() - 0.1) < 1e-9); assert.equal(critPower(), 3);
  equip(giveGear('ironboots'));
  equip(giveGear('stonering'), 'ring1');
  assert.equal(armor(), CLOTHES.ironboots.def + 1);
  assert.ok(G.S.gear.worn.ring1);
});
