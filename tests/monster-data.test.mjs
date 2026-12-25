// v345: every creature lives in one table (data/monsters.js) with plain-number stats, its zones and its loot.
// These tests keep that table well-formed, so a balance patch or a new kind cannot quietly break a spawn, the
// Bestiary or a stat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MONSTERS, ZONES, statAt, statsAt, livesIn, kindsFor, kindsIn, UNDEAD, CHARGE, HP_SCALE, HP_GROWTH } from '../src/data/monsters.js';
import { HOW } from '../src/data/bestiary.js';
import { LOOT } from '../src/data/loot.js';
import { fixture } from '../tools/monster_stats.mjs';

const KINDS = Object.keys(MONSTERS);
const goodStat = (s) => (typeof s === 'number' && s >= 0)
  || (Array.isArray(s) && (s.length === 2 || s.length === 3) && s[0] >= 0 && s[1] > 0 && (s[2] === undefined || s[2] > 0));

test('stats are the ones in the fixture (after an intended change: node tools/monster_stats.mjs --fixture)', () => {
  const want = JSON.parse(readFileSync(new URL('./fixtures/monster-stats.json', import.meta.url)));
  assert.deepEqual(fixture(), want);
});

test('every kind is well formed', () => {
  for (const k of KINDS) {
    const d = MONSTERS[k];
    assert.ok(d.name, `${k} has a name`);
    assert.ok(d.zones?.length && d.zones.every((z) => ZONES.includes(z)), `${k}: zones ${d.zones}`);
    for (const s of ['hp', 'dmg', 'speed']) assert.ok(goodStat(d[s]), `${k}.${s} is a number or [base, every, cap?]`);
    assert.ok(d.xp > 0, `${k} gives XP`);
    assert.ok(HOW[d.move], `${k}: move ${d.move} has a Bestiary line`);
    assert.ok(d.loot?.length, `${k} has loot`);
    if (livesIn(k, 'hollow')) assert.ok(d.from >= 1 && (d.to ?? Infinity) >= d.from, `${k}: Hollow floors`);
    else assert.equal(d.from, undefined, `${k}: from only means something in the Hollow`);
    assert.equal(!!d.season, livesIn(k, 'night'), `${k}: a night creature has a season, and only it`);
    assert.equal(!!d.lives, livesIn(k, 'duskmarch') || livesIn(k, 'lair'), `${k}: a Duskmarch creature or a boss has its Bestiary line, and only they`);
    assert.equal(!!d.boss || k === 'sunlessking', livesIn(k, 'lair'), `${k}: a boss lives in its lair, and only a boss`);   // 270: the Sunless King's fight is his hall's own
    if (d.boss) {
      assert.ok(d.boss.scale >= 1 && d.boss.rage > 0 && d.boss.rageSpeed > 0, `${k}: boss size and rage`);
      assert.ok(d.boss.marks.every((x, i, a) => x > 0 && x < 1 && (!i || x < a[i - 1])), `${k}: marks fall from full health`);
      assert.ok(MONSTERS[d.boss.calls[0]] && d.boss.calls[1] >= 1, `${k}: calls a real kind`);
    }
    if (d.move === 'swarm') assert.ok(d.pack?.[0] >= 1 && d.pack[1] >= d.pack[0], `${k}: a swarm has a pack`);
    if (d.move === 'charge') for (const f of ['windup', 'rush', 'time', 'recover', 'range', 'times', 'stun']) assert.ok(d[f] > 0, `${k}: charger ${f}`);
  }
  assert.deepEqual(Object.keys(LOOT), KINDS, 'the loot lookup is the table');
});

test('statAt reads every stat format', () => {
  assert.equal(statAt('rattler', 'hp', 99), 18 * HP_SCALE, 'a plain number is the same on every floor');
  assert.equal(statAt('skeleton', 'hp', 30), 12 * HP_SCALE + 10 * HP_GROWTH, '[base, every]: the base on Stardew\'s scale, the growth less (v404)');
  assert.equal(statAt('slime', 'speed', 5), 18 + 10, 'every 0.5 is +2 a floor');
  assert.equal(statAt('slime', 'speed', 50), 18 + 20, 'the cap stops the growth');
  assert.equal(statAt('boar', 'hp', 30), CHARGE.tough * (8 * HP_SCALE + 10 * HP_GROWTH), "a charger's health is times its tough");
  assert.equal(statAt('bristle', 'hp', 1), CHARGE.tough * 7 * HP_SCALE);
  assert.deepEqual(statsAt('mite', 10), { hp: 2 * HP_SCALE + 2 * HP_GROWTH, dmg: 4, speed: 14 });   // v365: damage [4, 12, 6]; v404: health on Stardew's scale
});

test('spawn lists come from zones and floors', () => {
  const v = kindsFor('vent', 3), p = kindsFor('peak', 3);   // v390 (roadmap 123a): each climb its own six
  assert.equal(v.length, 6); assert.equal(p.length, 6); assert.ok(!v.some((k) => p.includes(k)), 'the Smoke Peak and the Vent share no creature');
  assert.ok(kindsFor('hollow', 40).includes('crab') && !kindsFor('hollow', 41).includes('crab'), 'to is the last floor');
  assert.ok(!kindsFor('hollow', 2).includes('mite') && kindsFor('hollow', 3).includes('mite'), 'from is the first');
  for (const z of ['hollow', 'cavern', 'vent', 'peak']) for (const k of kindsFor(z, 200)) assert.ok(livesIn(k, z), `${k} in ${z}`);
  for (const k of [...kindsIn('night'), ...kindsIn('duskmarch')]) for (const z of ['hollow', 'cavern', 'vent', 'peak']) assert.ok(!kindsFor(z, 100).includes(k), `${k} never in a dungeon`);
  assert.equal(kindsIn('night').length, 4, 'one night creature a season');
});

test('undead is a tag on the kind', () => {
  assert.deepEqual(UNDEAD, KINDS.filter((k) => MONSTERS[k].tags.includes('undead')));
  assert.ok(UNDEAD.includes('skeleton') && UNDEAD.includes('haunt') && !UNDEAD.includes('slime'));
});

// v346: spawn weights (v352: set by role; kinds left at 1 still draw evenly among themselves).
test('spawn weights: a weighted draw, per zone, and even when every weight is 1', async () => {
  const { pickKind, spawnShare, weightIn } = await import('../src/data/monsters.js');
  // v353: a weight is a number, bands by depth [[from, w], ...] rising, or either per zone.
  const okOne = (v) => (typeof v === 'number' ? v >= 0 : Array.isArray(v) && v.length > 0 && v.every(([f, x], i) => f >= 1 && x >= 0 && (!i || f > v[i - 1][0])));
  for (const k of KINDS) {
    const w = MONSTERS[k].weight;
    assert.ok(w === undefined || okOne(w) || (typeof w === 'object' && !Array.isArray(w) && Object.entries(w).every(([z, v]) => ZONES.includes(z) && okOne(v))), `${k}: weight`);
  }
  const kinds = ['bat', 'wraith', 'scuttler', 'sprite'];   // all weight 1
  for (let i = 0; i < kinds.length; i++) assert.equal(pickKind(kinds, 'hollow', () => (i + 0.5) / kinds.length), kinds[i], 'weight 1: the even draw');
  const share = spawnShare('hollow', 60);
  assert.ok(Math.abs(Object.values(share).reduce((a, b) => a + b, 0) - 1) < 1e-9);
  const was = MONSTERS.slime.weight;
  try {
    MONSTERS.slime.weight = { hollow: 3, vent: 0 };
    assert.equal(weightIn('slime', 'hollow'), 3); assert.equal(weightIn('slime', 'cavern'), 1, 'a zone left out counts 1');
    const s = spawnShare('hollow', 1), crab = weightIn('crab', 'hollow');   // the slime and the pebble crab
    assert.equal(s.slime, 3 / (3 + crab)); assert.equal(s.crab, crab / (3 + crab));
    const cut = 3 / (3 + crab);
    assert.equal(pickKind(['slime', 'crab'], 'hollow', () => cut - 0.01), 'slime'); assert.equal(pickKind(['slime', 'crab'], 'hollow', () => cut + 0.01), 'crab');
    MONSTERS.slime.weight = 0;
    assert.equal(pickKind(['slime', 'crab'], 'hollow', () => 0), 'crab', 'weight 0: never picked');
  } finally { if (was === undefined) delete MONSTERS.slime.weight; else MONSTERS.slime.weight = was; }
});

// v352: the reasons behind the weights and notice distances, kept true by any later tuning.
test('tuning: swarms are a fair share of bodies, early floors are not half mimics, attackers notice before they strike', async () => {
  const { spawnShare, noticeOf, SHOOT, CHARGE, BURROW } = await import('../src/data/monsters.js');
  const bodies = (zone, floor, k) => {   // a kind's share of the bodies on a floor (a swarm's pack counts each)
    const s = spawnShare(zone, floor), n = (x) => (MONSTERS[x].pack ? (MONSTERS[x].pack[0] + MONSTERS[x].pack[1]) / 2 : 1);
    const all = Object.entries(s).reduce((a, [x, p]) => a + p * n(x), 0);
    return s[k] * n(k) / all;
  };
  assert.ok(bodies('hollow', 45, 'puff') < 0.25, `soot puffs ${bodies('hollow', 45, 'puff').toFixed(2)} of floor 45`);
  assert.ok(bodies('cavern', 1, 'dustdevil') < 0.25, 'dust devils');
  assert.ok(bodies('hollow', 1, 'crab') < 0.4, 'floor 1 is mostly slimes, not hidden crabs');
  for (const k of KINDS) {
    const d = MONSTERS[k];
    if (d.move === 'shoot') assert.ok(noticeOf(k) > SHOOT.far, `${k} notices you before you are in its range`);
    if (d.move === 'charge') assert.ok(noticeOf(k) > CHARGE.range, `${k} comes for you before it charges`);
    if (d.move === 'burrow') assert.ok(noticeOf(k) > BURROW.rise, `${k} tracks you before it rises`);
  }
});

// v353: weights in bands by depth: common early, rare deep (or the other way), floor by floor of its own zone.
test('weights in bands by depth follow the floor of their zone', async () => {
  const { weightIn, spawnShare, pickKind } = await import('../src/data/monsters.js');
  const was = MONSTERS.slime.weight;
  try {
    MONSTERS.slime.weight = { hollow: [[1, 3], [30, 1], [60, 0.5]] };
    assert.equal(weightIn('slime', 'hollow', 1), 3); assert.equal(weightIn('slime', 'hollow', 29), 3);
    assert.equal(weightIn('slime', 'hollow', 30), 1); assert.equal(weightIn('slime', 'hollow', 59), 1);
    assert.equal(weightIn('slime', 'hollow', 60), 0.5); assert.equal(weightIn('slime', 'hollow', 150), 0.5);
    assert.equal(weightIn('slime', 'cavern', 5), 1, 'a zone without bands is untouched');
    assert.ok(spawnShare('hollow', 1).slime > spawnShare('hollow', 90).slime, 'commoner early than deep');
    assert.equal(pickKind(['slime', 'mite'], 'hollow', () => 0.7, 1), 'slime', 'floor 1: 3 to 1');
    assert.equal(pickKind(['slime', 'mite'], 'hollow', () => 0.7, 90), 'mite', 'floor 90: 0.5 to 1');
    MONSTERS.slime.weight = [[5, 2]];
    assert.equal(weightIn('slime', 'hollow', 1), 2, 'above the first band: the first band');
    assert.equal(weightIn('slime', 'vent', 9), 2, 'bands without a zone apply everywhere');
  } finally { if (was === undefined) delete MONSTERS.slime.weight; else MONSTERS.slime.weight = was; }
});

// v354: the Hollow's mix changes as you go down: its first kinds fade, the deep ones arrive rare and grow commoner.
test('tuning by depth: early kinds fade deeper, late kinds ramp in', async () => {
  const { weightIn } = await import('../src/data/monsters.js');
  for (const k of ['slime', 'mite', 'beetle', 'boar']) assert.ok(weightIn(k, 'hollow', 100) < weightIn(k, 'hollow', MONSTERS[k].from), `${k} is rarer deep than where it starts`);
  for (const k of ['skeleton', 'serpent', 'gloomhound', 'spitter', 'shellback']) assert.ok(weightIn(k, 'hollow', MONSTERS[k].from) < weightIn(k, 'hollow', MONSTERS[k].from + 20), `${k} arrives rare and grows commoner`);
  assert.equal(weightIn('serpent', 'peak', 5), 0.5, 'its weight in the Smoke Peak (the Vent\'s, before v390) is untouched');
});

// v365: damage follows Stardew by role and stops growing (Nuno: floor 50 nearly one-hit you). A starting farmer
// (100 health, no defense) takes at least four plain hits from anything on Hollow floor 50, and no dungeon kind
// passes Stardew's deepest (32) at any depth.
test('damage stays on the Stardew scale at every depth', () => {
  for (const k of kindsFor('hollow', 50)) assert.ok(statAt(k, 'dmg', 50) <= 25, `${k} hits for ${statAt(k, 'dmg', 50)} on floor 50`);
  for (const k of KINDS) for (const f of [120, 190, 400]) assert.ok(statAt(k, 'dmg', f) <= 32, `${k} hits for ${statAt(k, 'dmg', f)} at strength ${f}`);
  assert.equal(statAt('slime', 'dmg', 1), 5);   // Stardew's green slime
});

// v404: creature health on Stardew's scale, so a starter blade no longer kills in one blow.
test('the old blade needs about seven blows for a floor-1 slime; bats and bone walkers sit near Stardew\'s at both ends', async () => {
  const { WEAPONS } = await import('../src/data/weapons.js');
  const hits = Math.ceil(statAt('slime', 'hp', 1) / WEAPONS.oldblade.damage);
  assert.ok(hits >= 6 && hits <= 8, `${hits} blows (Stardew's rusty sword on a green slime: about 7)`);
  assert.ok(Math.abs(statAt('bat', 'hp', 1) - 24) <= 6, 'a cave bat near Stardew\'s bat (24)');
  assert.ok(Math.abs(statAt('bat', 'hp', 100) - 80) <= 10, 'at floor 100 near the lava bat (80)');
  assert.ok(Math.abs(statAt('skeleton', 'hp', 100) - 140) <= 15, 'a bone walker at floor 100 near Stardew\'s skeleton (140)');
});
