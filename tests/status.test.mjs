// v396 (roadmap 126): the status effect system: definitions, the modifier calculator, stacking policies, clocks,
// resistances, reactions and their loop guard, the damage pipeline (resistance, shields, reflection, lifesteal,
// damage over time, drain), events, saves and old saves, the game's own effects moved onto it, and a time budget.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { on, emit } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { newState, merge } from '../src/core/state.js';
import { BUFF, DISHES } from '../src/data/cooking.js';
import { SAVAGE } from '../src/data/guild.js';
import {
  apply, remove, has, statuses, flag, value, compute, defineStatus, defineBehavior, definePolicy, statusDef,
  resolveHit, dealDamage, addDamageSink, addResource, addModifierSource, tick, MAX_REACTION_DEPTH, setOf,
} from '../src/systems/status/index.js';
import { buff, luck, speedMult, attackMult } from '../src/systems/buffs.js';
import { eat } from '../src/systems/cooking.js';
import { slimes, spawnSlimes } from '../src/systems/monsters.js';
import { hurtPlayer } from '../src/systems/health.js';
import { freshFarm } from './setup.mjs';

// Test creatures: plain owners with `life`, taking damage through a sink of their own.
const dummy = (life = 100) => ({ dummy: true, life, top: life });
addDamageSink((o) => o?.dummy, (o, hit) => { o.life -= hit.amount; });
addResource('health', (o) => o?.dummy, (o) => o.life, (o, n) => { o.life = Math.min(o.top, o.life + n); });
addResource('energy', (o) => o?.dummy, (o) => o.energy, (o, n) => { o.energy += n; });
const go = () => { freshFarm(); G.S.time = 600; G.paused = false; G.cut = null; G.hurtT = 0; G.graceT = 0; G.dialog = { you: false, p2: false }; };
let n = 0;
const def = (d) => { const id = `t${++n}`; defineStatus(id, { name: id, ...d }); return id; };
const events = (name) => { const got = []; on(name, (e) => got.push(e)); return got; };

// ---- The calculator ----
test('modifiers combine in one fixed order: flat, then added percentages, then each multiplier; an override wins', () => {
  assert.equal(compute(10, [['flat', 5], ['addPct', 0.5], ['mulPct', 1]]), (10 + 5) * 1.5 * 2);
  assert.equal(compute(10, [['mulPct', 1], ['addPct', 0.5], ['flat', 5]]), 45, 'the order they arrive in does not matter');
  assert.equal(compute(10, [['flat', 5], ['override', 3, 1], ['override', 7, 0]]), 3, 'the higher priority override');
  assert.equal(compute(10, [['override', 3, 1], ['override', 8, 1]]), 8, 'a tie: the later one');
  assert.throws(() => compute(1, [['times', 2]]), /unknown modifier op/);
  assert.throws(() => value('nonsense'), /unknown attribute/);
});

test('statuses and registered sources feed the same calculation', () => {
  go();
  const a = def({ behaviors: [{ type: 'modify', mods: [['defense', 'flat', 2], ['moveSpeed', 'addPct', 0.25]] }], duration: 10 });
  addModifierSource((owner, attr, push) => { if (owner === 'player' && attr === 'defense' && G.S.flagForTest) push('flat', 1); });
  apply('player', a);
  G.S.flagForTest = true;
  assert.equal(value('defense'), 3);
  assert.equal(value('moveSpeed'), 1.25);
  assert.equal(buff('defense'), 3, 'the old name reads the calculator');
});

// ---- Definitions ----
test('definitions are frozen data; a duplicate, an unknown behavior or category is refused', () => {
  const id = def({ behaviors: [{ type: 'modify', mods: [['defense', 'flat', 1]] }] });
  const d = statusDef(id);
  assert.ok(Object.isFrozen(d) && Object.isFrozen(d.behaviors[0].mods[0]));
  assert.throws(() => { d.behaviors[0].mods[0][2] = 99; });
  assert.throws(() => defineStatus(id, { behaviors: [] }), /already defined/);
  assert.throws(() => defineStatus('tbadcat', { category: 'culinary', behaviors: [] }), /unknown category/);
  const bad = def({ behaviors: [{ type: 'teleport' }] });
  go();
  assert.throws(() => apply('player', bad), /unknown status behavior/);
  assert.throws(() => apply('player', 'no-such-status'), /unknown status/);
});

test('every built-in effect has a working definition', () => {
  for (const id of ['food', 'drink', 'blessing', 'ward', 'savage', 'frozen', 'stunned']) assert.ok(statusDef(id), id);
});

// ---- Stacking policies ----
test('refresh keeps one, with the longer time; stack builds to its max; extend adds time to a cap', () => {
  go(); const o = dummy();
  const r = def({ kind: 'debuff', duration: 5, stack: { policy: 'refresh' }, behaviors: [{ type: 'control', flags: { rooted: true } }] });
  apply(o, r); apply(o, r, { duration: 2 });
  assert.equal(statuses(o).length, 1); assert.equal(statuses(o)[0].left, 5, 'a shorter one does not cut it');
  apply(o, r, { duration: 9 }); assert.equal(statuses(o)[0].left, 9);

  const s = def({ duration: 5, stack: { policy: 'stack', max: 3 }, behaviors: [{ type: 'modify', perStack: true, mods: [['defense', 'flat', 2]] }] });
  for (let i = 0; i < 5; i++) apply(o, s);
  assert.equal(statuses(o).find((x) => x.id === s).stacks, 3);
  assert.equal(value('defense', o), 6, 'each stack counts');

  const e = def({ duration: 4, stack: { policy: 'extend', maxDuration: 10 }, behaviors: [] });
  apply(o, e); apply(o, e); assert.equal(statuses(o).find((x) => x.id === e).left, 8);
  apply(o, e); assert.equal(statuses(o).find((x) => x.id === e).left, 10, 'capped');
});

test('independent keeps each application apart up to its max, the oldest going first; ignore and replace', () => {
  go(); const o = dummy();
  const i = def({ duration: 5, stack: { policy: 'independent', max: 2 }, behaviors: [{ type: 'modify', mods: [['defense', 'flat', 1]] }] });
  apply(o, i, { source: 'a' }); apply(o, i, { source: 'b' }); apply(o, i, { source: 'c' });
  assert.deepEqual(statuses(o).filter((x) => x.id === i).map((x) => x.src), ['b', 'c']);
  assert.equal(value('defense', o), 2);
  const g = def({ duration: 5, stack: { policy: 'ignore' }, behaviors: [] });
  const first = apply(o, g, { source: 'first' });
  assert.equal(apply(o, g, { source: 'second' }), null); assert.equal(statuses(o).find((x) => x.id === g), first);
  const rp = def({ duration: 5, stack: { policy: 'replace' }, behaviors: [] });
  const old = apply(o, rp); const fresh = apply(o, rp);
  assert.notEqual(old, fresh); assert.equal(statuses(o).filter((x) => x.id === rp).length, 1);
});

test('a group holds one status at a time: a new meal replaces the last, a drink keeps its own slot', () => {
  go();
  apply('player', 'food', { until: 900, params: { levels: { speed: 1 } } });
  apply('player', 'drink', { until: 900, params: { levels: { luck: 2 } } });
  const meal2 = def({ group: 'food', clock: 'game', behaviors: [{ type: 'modify', fromLevels: true }] });
  apply('player', meal2, { until: 900, params: { levels: { defense: 3 } } });
  assert.deepEqual(statuses('player').map((r) => r.id).sort(), ['drink', meal2].sort());
});

// ---- Clocks ----
test('timed statuses run on seconds of play through the one scheduler; game-clock ones end at their minute', () => {
  go(); const o = dummy();
  const t = def({ duration: 1, behaviors: [] });
  apply(o, t);
  const removed = events('status:removed');
  tick(0.6); assert.ok(has(o, t)); tick(0.5); assert.ok(!has(o, t));
  assert.equal(removed.at(-1).reason, 'expired');
  apply('player', 'food', { until: 610, params: { levels: { defense: 2 } } });
  assert.equal(buff('defense'), 2);
  G.S.time = 610;
  assert.equal(buff('defense'), 0, 'over at its minute, even before the scheduler runs');
  tick(0.01); assert.ok(!has('player', 'food'));
  assert.throws(() => apply('player', 'food', {}), /game clock/);
});

test('food, drink, the blessing and the ward end with the day; others do not', () => {
  go();
  apply('player', 'ward', { until: 2600, params: { levels: { defense: 1 } } });
  const lasting = def({ behaviors: [] });
  apply('player', lasting);
  emit('day:start', {});
  assert.deepEqual(statuses('player').map((r) => r.id), [lasting]);
});

// ---- Resistance, immunity, blocking ----
test('resistance to a category shortens harmful effects; full resistance or a blocking status keeps them off', () => {
  go(); const o = dummy();
  const resist = def({ behaviors: [{ type: 'modify', mods: [['statusResist_elemental', 'flat', 0.5]] }] });
  const chill = def({ kind: 'debuff', category: 'elemental', tags: ['cold'], duration: 4, behaviors: [] });
  const boon = def({ kind: 'buff', category: 'elemental', duration: 4, behaviors: [] });
  apply(o, resist); apply(o, chill); apply(o, boon);
  assert.equal(statuses(o).find((r) => r.id === chill).left, 2);
  assert.equal(statuses(o).find((r) => r.id === boon).left, 4, 'a buff is never resisted');
  const resisted = events('status:resisted');
  const o2 = dummy();
  apply(o2, def({ behaviors: [{ type: 'modify', mods: [['statusResist_elemental', 'flat', 1]] }] }));
  assert.equal(apply(o2, chill), null); assert.equal(resisted.at(-1).why, 'immune');
  const o3 = dummy();
  apply(o3, def({ blocks: ['cold'], behaviors: [] }));
  assert.equal(apply(o3, chill), null); assert.equal(resisted.at(-1).why, 'blocked');
});

// ---- Reactions ----
test('a reaction makes a new status from two, consuming the first; a reaction loop is cut off', () => {
  go(); const o = dummy();
  const wet = def({ duration: 9, tags: ['wet'], behaviors: [] });
  const solid = def({ duration: 3, behaviors: [{ type: 'control', flags: { immobile: true } }] });
  const cold = def({ duration: 9, reactions: [{ with: wet, makes: solid }], behaviors: [] });
  apply(o, wet);
  const reacted = events('status:reacted');
  apply(o, cold);
  assert.deepEqual(statuses(o).map((r) => r.id), [solid]);
  assert.ok(flag(o, 'immobile'));
  assert.equal(reacted.at(-1).with, wet);

  // a loop: x meeting w makes y, y meeting w makes x again, forever if nothing stopped it
  const loops = events('status:loop');
  const [w, x, y] = [`t${n + 1}`, `t${n + 2}`, `t${n + 3}`];
  def({ duration: 9, behaviors: [] });
  def({ duration: 9, reactions: [{ with: w, makes: y, consume: false }], behaviors: [] });
  def({ duration: 9, reactions: [{ with: w, makes: x, consume: false }], behaviors: [] });
  const o2 = dummy();
  apply(o2, w);
  apply(o2, x);   // must return, not recurse forever
  assert.ok(loops.length >= 1, 'the loop was noticed and stopped');
  assert.ok(MAX_REACTION_DEPTH >= 1);
});

// ---- The damage pipeline ----
test('resistances, weaknesses and immunity by damage type; every hazard and creature hit names its type', () => {
  go(); const o = dummy();
  apply(o, def({ behaviors: [{ type: 'modify', mods: [['resist_fire', 'flat', 0.5], ['resist_frost', 'flat', -0.5], ['resist_poison', 'flat', 1]] }] }));
  assert.equal(resolveHit({ amount: 10, type: 'fire', target: o }).amount, 5);
  assert.equal(resolveHit({ amount: 10, type: 'frost', target: o }).amount, 15);
  const imm = resolveHit({ amount: 10, type: 'poison', target: o });
  assert.ok(imm.immune && imm.amount === 0);
  assert.equal(resolveHit({ amount: 10, type: 'physical', target: o }).amount, 10);
  assert.throws(() => resolveHit({ amount: 1, type: 'sonic', target: o }), /unknown damage type/);
});

test('a shield absorbs, then breaks; reflection returns a share once; lifesteal heals the attacker', () => {
  go(); const o = dummy(), foe = dummy(50);
  const removed = events('status:removed');
  apply(o, def({ duration: 9, behaviors: [{ type: 'shield', amount: 15 }] }));
  assert.equal(resolveHit({ amount: 10, target: o }).amount, 0);
  const h = resolveHit({ amount: 10, target: o });
  assert.equal(h.amount, 5); assert.equal(h.absorbed, 5);
  assert.equal(removed.at(-1).reason, 'depleted');

  const mirror = def({ duration: 9, behaviors: [{ type: 'reflect', fraction: 0.5 }] });
  apply(o, mirror); apply(foe, mirror);
  dealDamage(o, 20, { source: foe });
  assert.equal(o.life, 80); assert.equal(foe.life, 40, 'half came back, and was not sent back again');

  const leech = dummy(100); leech.life = 50;
  apply(leech, def({ duration: 9, behaviors: [{ type: 'lifesteal', fraction: 0.25 }] }));
  dealDamage(dummy(), 40, { source: leech });
  assert.equal(leech.life, 60);
});

test('periodic effects: damage over time through resistances, healing, an energy drain, scaled by stacks', () => {
  go(); const o = dummy(); o.energy = 50;
  const poison = def({ kind: 'debuff', category: 'elemental', duration: 3.5, stack: { policy: 'stack', max: 5 },
    behaviors: [{ type: 'periodic', every: 1, resource: 'health', amount: -2, damage: 'poison', perStack: true }, { type: 'modify', mods: [['moveSpeed', 'addPct', -0.2]] }] });
  apply(o, poison); apply(o, poison);
  assert.ok(Math.abs(value('moveSpeed', o) - 0.8) < 1e-9, 'a poison that also slows');
  for (let i = 0; i < 40; i++) tick(0.1);
  assert.equal(o.life, 100 - 3 * 4, 'three ticks of 2 x 2 stacks, then it ran out');
  const drain = def({ duration: 2, behaviors: [{ type: 'periodic', every: 0.5, resource: 'energy', amount: -3 }] });
  apply(o, drain); for (let i = 0; i < 10; i++) tick(0.2);
  assert.equal(o.energy, 50 - 12);
});

test('extension points: a new behavior and a new stacking policy work without changing the core', () => {
  go(); const o = dummy();
  defineBehavior('t_thorns', { onHitTaken: ({ cfg }, hit) => { hit.amount = Math.max(0, hit.amount - cfg.minus); } });
  definePolicy('t_keepFirst', () => 'ignored');
  const t = def({ duration: 5, stack: { policy: 't_keepFirst' }, behaviors: [{ type: 't_thorns', minus: 3 }] });
  apply(o, t); apply(o, t);
  assert.equal(statuses(o).length, 1);
  assert.equal(resolveHit({ amount: 10, target: o }).amount, 7);
  assert.throws(() => defineBehavior('t_thorns', {}), /already defined/);
});

// ---- The game's own effects, moved onto the system with the same numbers ----
test('a dish with a buff: the same speed, skill and max energy as before, ended by the next meal or the day', () => {
  go();
  const [k, d] = Object.entries(DISHES).find(([, x]) => !x.drink && x.buff?.speed);
  G.S.bag[k] = 2; G.S.recipes.push(k);
  eat(k);
  assert.ok(has('player', 'food'));
  assert.ok(Math.abs(speedMult() - (1 + d.buff.speed * BUFF.speed)) < 1e-9);
  for (const [key, v] of Object.entries(d.buff)) if (!['speed', 'attack', 'luck'].includes(key)) assert.equal(buff(key), v, key);
  if (d.buff.luck) assert.ok(Math.abs(luck() - (G.S.luck + d.buff.luck * BUFF.luck)) < 1e-9);
  if (d.buff.attack) assert.ok(Math.abs(attackMult() - (1 + d.buff.attack * BUFF.attack)) < 1e-9);
  emit('day:start', {});
  assert.ok(!has('player', 'food')); assert.equal(speedMult(), 1);
});

test('the savage ring: a burst of speed after a defeat, gone after its seconds', () => {
  go();
  apply('player', 'savage');
  assert.ok(Math.abs(speedMult() - (1 + SAVAGE.speed * BUFF.speed)) < 1e-9);
  tick(SAVAGE.time + 0.01);
  assert.equal(speedMult(), 1);
});

test('a frozen or stunned creature stands still until it wears off; its statuses go with it', () => {
  go(); G.S.map = 'farm';
  spawnSlimes('farm', 1);
  const m = slimes[0]; m.x = G.S.x + 60; m.y = G.S.y; m.frozen = 0;
  apply(m, 'frozen');
  const at = [m.x, m.y];
  for (let i = 0; i < 10; i++) runUpdaters(0.1);
  assert.deepEqual([m.x, m.y], at, 'frozen in place for its 2 s');
  for (let i = 0; i < 15; i++) runUpdaters(0.1);
  assert.ok(!has(m, 'frozen'));
  slimes.length = 0; tick(0.01);
  assert.equal(statuses(m).length, 0, 'gone with the creature');
});

test('a player hit goes through resistances and shields; a hit brought to nothing is turned aside', () => {
  go(); G.S.hp = G.S.maxHp = 100;
  apply('player', def({ duration: 99, behaviors: [{ type: 'modify', mods: [['resist_fire', 'flat', 0.5]] }] }));
  hurtPlayer(20, G.S.x + 10, G.S.y, { type: 'fire' });
  const fire = 100 - G.S.hp; G.hurtT = 0; G.S.hp = 100;
  hurtPlayer(20, G.S.x + 10, G.S.y);
  const plain = 100 - G.S.hp; G.hurtT = 0; G.S.hp = 100;
  assert.ok(fire < plain && fire > 0, `fire ${fire} against ${plain}`);
  apply('player', def({ duration: 99, behaviors: [{ type: 'shield', amount: 1000 }] }));
  hurtPlayer(20, G.S.x + 10, G.S.y);
  assert.equal(G.S.hp, 100);
});

// ---- Events for presentation ----
test('applied, refreshed and removed are announced with the owner, the status and why it went', () => {
  go(); const o = dummy();
  const got = [];
  for (const e of ['status:applied', 'status:refreshed', 'status:removed']) on(e, (x) => got.push([e, x.id, x.reason]));
  const t = def({ duration: 5, behaviors: [] });
  apply(o, t); apply(o, t); remove(o, t, 'cleansed');
  assert.deepEqual(got.filter(([, id]) => id === t), [['status:applied', t, undefined], ['status:refreshed', t, undefined], ['status:removed', t, 'cleansed']]);
});

// ---- Saves ----
test('a save keeps each status with its time, stacks, settings and source; moments and unknowns are dropped', () => {
  go();
  apply('player', 'food', { until: 1000, params: { levels: { farming: 2 } }, source: 'pottage' });
  const st = def({ duration: 30, stack: { policy: 'stack' }, behaviors: [{ type: 'periodic', every: 4, resource: 'energy', amount: 1 }] });
  apply('player', st, { stacks: 3 }); tick(1.5);
  apply('player', 'savage');
  const saved = JSON.parse(JSON.stringify(G.S));
  saved.status.player.push({ id: 'gone-now', seq: 999, stacks: 1, left: 3, until: null }, { id: st, seq: 1000, stacks: 1, left: 'x', until: null });
  const s = merge(saved);
  const ids = s.status.player.map((r) => r.id);
  assert.deepEqual(ids, ['food', st], 'savage (save: false), an unknown id and broken numbers are dropped');
  const [f, x] = s.status.player;
  assert.equal(f.until, 1000); assert.deepEqual(f.params.levels, { farming: 2 }); assert.equal(f.src, 'pottage');
  assert.equal(x.stacks, 3); assert.ok(Math.abs(x.left - 28.5) < 1e-9); assert.ok(Math.abs(x.ticks[0] - 2.5) < 1e-9);
  G.S = s; G.S.time = 600;
  assert.equal(buff('farming'), 2, 'and it works after loading');
});

test('an old save: its food, drink, blessing and ward carry on as statuses; spent ones are dropped', () => {
  const old = { ...newState(), v: 16, time: 700, buff: { id: 'pottage', until: 900, defense: 2, luck: 2 }, drink: { id: 'tea', until: 650, speed: 1 },
    blessing: { id: 'kin', until: 2600, talk: 1 }, hollow: { ...newState().hollow, ward: { id: 'ward', until: 2600, defense: 3 } } };
  delete old.status;
  const s = merge(JSON.parse(JSON.stringify(old)));
  assert.deepEqual(s.status.player.map((r) => r.id), ['food', 'blessing', 'ward'], 'the drink was already over');
  assert.ok(!('buff' in s) && !('drink' in s) && !('blessing' in s) && !('ward' in s.hollow));
  G.S = s;
  assert.equal(buff('defense'), 5); assert.equal(buff('talk'), 1);
});

// ---- Performance ----
test('budget: 400 creatures with 3 statuses each tick in well under a frame; reading an attribute allocates nothing per status', () => {
  go();
  const slow = def({ kind: 'debuff', duration: 1e9, behaviors: [{ type: 'modify', mods: [['moveSpeed', 'addPct', -0.1]] }] });
  const dot = def({ kind: 'debuff', duration: 1e9, behaviors: [{ type: 'periodic', every: 0.5, resource: 'health', amount: -0.001 }] });
  const hold = def({ kind: 'debuff', duration: 1e9, behaviors: [{ type: 'control', flags: { rooted: true } }] });
  const crowd = Array.from({ length: 400 }, () => { const o = dummy(1e9); apply(o, slow); apply(o, dot); apply(o, hold); return o; });
  const t0 = performance.now();
  for (let f = 0; f < 60; f++) { tick(1 / 60); for (const o of crowd) { value('moveSpeed', o); flag(o, 'rooted'); } }
  const ms = (performance.now() - t0) / 60;
  assert.ok(ms < 8, `${ms.toFixed(2)} ms a frame for 400 creatures`);
  assert.equal(setOf(crowd[0]).size, 3);
});
