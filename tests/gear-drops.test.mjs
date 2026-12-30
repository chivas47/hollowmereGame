// v401 (roadmap 128b): rarity, affixes and gear drops: what may drop at a depth, how rarity leans deeper, affixes by
// rarity and tier, creatures and chests dropping, a full bag sending pieces to the lost and found, salvaging, saves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit, on } from '../src/core/events.js';
import { newState, merge } from '../src/core/state.js';
import { GEAR_BASES, GEAR_BAG, aPiece, lineOf } from '../src/data/gear.js';
import { AFFIXES, RARITY_AFFIXES, SALVAGE, NO_DROP, rarityWeights } from '../src/data/affixes.js';
import { MONSTERS, theCreature } from '../src/data/monsters.js';
import { ATTRIBUTES } from '../src/data/attributes.js';
import { droppable, rollRarity, rollAffixes, rollPiece, dropGear } from '../src/systems/gearRolls.js';
import { giveGear, giveFind, equip, carried, piece, claimLostGear, lostGear, LOST, describePiece, critChance } from '../src/systems/gear.js';
import { salvage } from '../src/systems/reforge.js';
import { value } from '../src/systems/status/index.js';
import { freshFarm, withRolls } from './setup.mjs';

const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
let s = 1; const rng = () => (s = (s * 16807) % 2147483647) / 2147483647;   // a fixed sequence, so the counts below are the same every run

test('every affix names an attribute that exists, fits real kinds, and has three ordered tiers', () => {
  for (const [id, a] of Object.entries(AFFIXES)) {
    assert.ok(ATTRIBUTES[a.attr], `${id}: ${a.attr}`);
    assert.equal(a.tiers.length, 3, id);
    assert.ok(a.kinds.length, id);
    for (const [lo, hi] of a.tiers) assert.ok(Math.abs(lo) <= Math.abs(hi), `${id}: ${lo} to ${hi}`);
  }
});

test('what drops follows depth: early weapons near the start, strong boots and trinkets only deep; never the special ones', () => {
  const shallow = Object.keys(droppable(5)), deep = Object.keys(droppable(150));
  assert.ok(shallow.includes('knife') && !shallow.includes('greatsword') && !shallow.includes('deepboots') && !shallow.some((k) => GEAR_BASES[k].kind === 'trinket'));
  assert.ok(deep.includes('greatsword') && deep.includes('deepboots') && deep.includes('frostrod'));
  for (const k of NO_DROP) assert.ok(!deep.includes(k), k);
});

test('rarity leans rarer the deeper; a boss drops rare or better; an elite draws twice', () => {
  const share = (level, opts = {}) => { s = 7; const n = 4000, c = {}; for (let i = 0; i < n; i++) { const r = rollRarity(level, opts, rng); c[r] = (c[r] || 0) + 1; } return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v / n])); };
  const top = share(1), deep = share(180);
  assert.ok(top.common > 0.55 && (top.epic || 0) < 0.03, JSON.stringify(top));
  assert.ok(deep.common < top.common && deep.epic > top.epic, JSON.stringify(deep));
  const boss = share(50, { boss: true });
  assert.equal((boss.common || 0) + (boss.uncommon || 0), 0);
  assert.ok(share(50, { elite: true }).common < share(50).common);
  assert.ok(rarityWeights(0).common > rarityWeights(0).epic);
});

test('affixes: as many as the rarity gives, all different, of the kind, in the tier of the item level', () => {
  s = 11;
  for (const [rarity, n] of Object.entries(RARITY_AFFIXES)) for (const kind of ['weapon', 'ring', 'boots', 'trinket']) {
    const a = rollAffixes(kind, rarity, 120, rng);
    assert.equal(a.length, n, `${kind} ${rarity}`);
    assert.equal(new Set(a.map((x) => x.id)).size, n);
    for (const x of a) {
      const def = AFFIXES[x.id], [lo, hi] = def.tiers[2];
      assert.ok(def.kinds.includes(kind));
      assert.ok(x.value >= Math.min(lo, hi) - 1e-9 && x.value <= Math.max(lo, hi) + 1e-9, `${x.id} ${x.value} in tier 3`);
    }
  }
  const early = withRolls(seq(8, () => 0.99), () => rollAffixes('ring', 'epic', 5));
  for (const x of early) assert.ok(Math.abs(x.value) <= Math.abs(AFFIXES[x.id].tiers[0][1]) + 1e-9, `${x.id} stays in tier 1 at level 5`);
});

test('a rolled piece is worn like any: its affixes go through the calculator and show on its card', () => {
  freshFarm();
  const uid = giveGear('tidering', { rarity: 'rare', level: 60, affixes: [{ id: 'keen', attr: 'critChance', op: 'flat', value: 0.04 }, { id: 'stout', attr: 'defense', op: 'flat', value: 2 }] });
  equip(uid);
  assert.ok(Math.abs(critChance() - 0.14) < 1e-9, 'its own 10% and the affix 4%');
  assert.equal(value('defense'), 2);
  const d = describePiece(uid);
  assert.equal(d.rarityName, 'Rare');
  assert.equal(d.lines.filter((l) => l.kind === 'affix').length, 2);
});

test('creatures drop now and then, bosses always; chests sometimes; the level follows the floor', () => {
  freshFarm();
  const before = carried().length;
  withRolls([0.5], () => emit('monster:slain', { kind: 'slime', map: 'mine', floor: 20, zone: 'hollow' }));
  assert.equal(carried().length, before, 'a roll above the 1.5% chance: nothing');
  s = 3; let got = 0;
  const real = Math.random; Math.random = rng;
  try { for (let i = 0; i < 2000; i++) emit('monster:slain', { kind: 'slime', map: 'mine', floor: 20, zone: 'hollow' }); } finally { Math.random = real; }
  got = carried().length + lostGear().length - before;
  assert.ok(got > 15 && got < 50, `${got} pieces from 2000 slimes (1.5%)`);
  freshFarm();
  emit('monster:slain', { kind: 'rootgnawer', map: 'mine', floor: 40, zone: 'hollow', boss: true });
  const boss = carried().find((u) => u !== 'oldblade');
  assert.ok(boss && RARITY_AFFIXES[piece(boss).rarity] >= 2 && piece(boss).level === 40, 'a boss: rare or better, at its floor');
  const p = rollPiece({ level: 130 }, () => 0.5);
  assert.equal(p.level, 130);
});

test('a full bag sends drops to the lost and found; salvage makes room and pays cinder shards', () => {
  freshFarm();
  while (carried().length < GEAR_BAG) giveGear('stonering');
  assert.equal(dropGear({ level: 30 }, 'Found'), LOST);
  assert.equal(lostGear().length, 1);
  assert.ok(!claimLostGear(0), 'no room yet');
  const one = carried().find((u) => u !== 'oldblade'), shards = G.S.bag.cinder || 0;
  assert.equal(salvage(one), SALVAGE.common);
  assert.equal(G.S.bag.cinder, shards + SALVAGE.common);
  assert.ok(!piece(one));
  assert.ok(claimLostGear(0)); assert.equal(lostGear().length, 0);
  assert.equal(salvage('oldblade'), 0, 'a worn piece is never salvaged');
});

test('rolled pieces and the lost and found survive a save; broken affixes are dropped', () => {
  freshFarm();
  const uid = giveGear('saber', { rarity: 'epic', level: 90, affixes: [{ id: 'might', attr: 'attackMult', op: 'addPct', value: 0.07 }] });
  G.S.gear.lost.push({ base: 'boots', rarity: 'uncommon', level: 12, affixes: [{ attr: 'moveSpeed', op: 'addPct', value: 0.03 }, { attr: 'nonsense', value: 1 }, { attr: 'defense', op: 'times', value: 2 }] });
  const s2 = merge(JSON.parse(JSON.stringify(G.S)));
  assert.deepEqual(s2.gear.items[uid], G.S.gear.items[uid]);
  assert.deepEqual(s2.gear.lost[0].affixes, [{ attr: 'moveSpeed', op: 'addPct', value: 0.03 }]);
  assert.equal(merge({ ...newState(), gear: { items: { x: { base: 'boots', rarity: 'mythic' } }, worn: { mainHand: 'oldblade' } } }).gear.items.x.rarity, 'common');
});

// 261: a level 100 guardian left a paring knife with 2 damage.
test('a boss drops nothing its depth has outgrown, and still every type and every piece with a power of its own', () => {
  for (const level of [10, 20, 40, 60, 70, 80, 100, 120, 140, 180]) {
    const all = droppable(level), boss = droppable(level, true), lines = (d) => [...new Set(Object.keys(d).map((k) => lineOf(k)?.line || k))].sort();
    assert.deepEqual(lines(boss), lines(all), `level ${level}: every type of weapon and armor, every ring and charm`);
    for (const k of Object.keys(boss)) if (lineOf(k)) {
      const best = Math.max(...Object.keys(all).filter((x) => lineOf(x)?.line === lineOf(k).line).map((x) => lineOf(x).strength));
      assert.ok(lineOf(k).strength >= best * 0.66, `level ${level}: ${k}, ${lineOf(k).strength} of ${best}`);
    }
    const total = (d) => Object.values(d).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(total(boss) - total(all)) < 1e-9, 'each kind is as likely as before');
  }
  assert.ok(droppable(100).knife && !droppable(100, true).knife && droppable(100, true).greatsword);
  s = 5; const real = Math.random; Math.random = rng;
  try {
    for (let i = 0; i < 400; i++) {
      freshFarm(); emit('monster:slain', { kind: 'emberwyrm', map: 'mine', floor: 100, zone: 'hollow', boss: true });
      const got = carried().find((u) => u !== 'oldblade'); assert.ok(droppable(piece(got).level, true)[piece(got).base], piece(got).base);
    }
  } finally { Math.random = real; }
});

// 257: "The skeleton dropped a rare iron gauntlets!" was a bone walker's.
test('a drop is said with the name you know the creature by, and the right words for the piece', () => {
  for (const [k, m] of Object.entries(MONSTERS)) {
    assert.equal(theCreature(k).toLowerCase(), `the ${m.name.replace(/^The /, '').toLowerCase()}`, k);
    if (m.boss) assert.equal(theCreature(k), m.name, `${k}: a boss keeps its capitals`);
  }
  for (const [k, b] of Object.entries(GEAR_BASES)) for (const r of [null, 'common', 'uncommon', 'rare', 'epic']) {
    const said = aPiece(k, r);
    assert.match(said, /^(an [aeiou]|a [^aeiou])/, said);
    assert.equal(said.includes(' pair of '), b.kind === 'boots' || b.kind === 'gloves', said);
  }
  assert.equal(aPiece('ironfists', 'rare'), 'a rare pair of iron gauntlets');
  assert.equal(aPiece('emberring'), 'an ember ring');
  freshFarm();
  const heard = []; let live = true; on('toast', (t) => live && heard.push(t));
  emit('monster:slain', { kind: 'thornback', map: 'briarwild', floor: 1, boss: true });
  withRolls(seq(12, () => 0), () => emit('monster:slain', { kind: 'skeleton', map: 'farm', floor: 1 }));
  giveFind('emberring');
  while (carried().length < GEAR_BAG) giveGear('ironhelm');
  giveGear('ironfists'); live = false;
  assert.ok(heard.some((t) => t.includes('the pair of iron gauntlets waits for you')), heard.join(' | '));
  assert.ok(heard.some((t) => /^The Thornback dropped an? (rare|epic) /.test(t)), heard.join(' | '));
  assert.ok(heard.some((t) => t.startsWith('The bone walker dropped a')), heard.join(' | '));
  assert.ok(heard.some((t) => t.startsWith('You found an ember ring!')), heard.join(' | '));
});
