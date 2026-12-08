// Roadmap 146: animals with character, and the Grange Fair's livestock class. Temperaments come from kind and name (the
// same on every load, all four in use), change friendship speed only until trust and never past Stardew's 1,000; a shy
// animal keeps away until 2 hearts; the show takes one animal a year and scores friendship, petting and manner.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { TEMPERAMENTS, TEMPER_KEYS, SHOW, SHY_TRUSTS } from '../src/data/temperament.js';
import { COOP, BARN } from '../src/data/upgrades.js';
import { temperOf, petGain, pet, wander, wanderPoint, LOVE } from '../src/systems/livestock.js';
import { showScore, showRank, enterShow, showEntry } from '../src/systems/show.js';
import { FESTIVALS } from '../src/data/festivals.js';
import { freshFarm } from './setup.mjs';

const fair = FESTIVALS.find((f) => f.key === 'grangefair');
const fairDay = (season) => ['Spring', 'Summer', 'Autumn', 'Winter'].indexOf(season) * 28 + fair.day;

test('a temperament comes from kind and name, and every one is in use', () => {
  const seen = new Set();
  for (const [kind, def] of [...Object.entries(COOP.animals), ...Object.entries(BARN.animals)]) for (const name of def.names || []) {
    const a = { kind, name }, t = temperOf(a);
    assert.ok(TEMPERAMENTS[t]); assert.equal(temperOf({ ...a, love: 900 }), t, 'friendship does not change it');
    seen.add(t);
  }
  assert.deepEqual([...seen].sort(), [...TEMPER_KEYS].sort());
});

test('temperament changes how fast an animal warms to you, only until it trusts you', () => {
  const S = freshFarm();
  const of = (t) => { for (let n = 0; n < 500; n++) { const a = { kind: 'cow', name: `Cow ${n}`, love: 0 }; if (temperOf(a) === t) return a; } };
  const friendly = of('friendly'), shy = of('shy'), lazy = of('lazy');
  assert.ok(petGain(friendly) > LOVE.pet && petGain(shy) < LOVE.pet && petGain(lazy) === LOVE.pet);
  friendly.love = shy.love = 400;
  assert.equal(petGain(friendly), LOVE.pet); assert.equal(petGain(shy), LOVE.pet);
  shy.love = 995; pet(shy); assert.equal(shy.love, LOVE.max, 'still tops out at 1,000');
  assert.equal(S.day, shy.pet);
});

test('a shy animal keeps away until 2 hearts, a friendly one comes over', () => {
  const pen = { yard: { x0: 0, y0: 0, x1: 20, y1: 20 } };
  const of = (t) => { for (let n = 0; n < 500; n++) { const a = { kind: 'sheep', name: `S${n}`, love: 0 }; if (temperOf(a) === t) return a; } };
  const shy = of('shy'), friendly = of('friendly');
  assert.equal(wander(shy).near, -1); assert.equal(wander(friendly).near, 1);
  shy.love = SHY_TRUSTS; assert.equal(wander(shy).near, 0);
  let toward = 0, away = 0;
  for (let i = 0; i < 50; i++) { toward += Math.hypot(wanderPoint(pen, 1, 0, 0).x, wanderPoint(pen, 1, 0, 0).y); away += Math.hypot(wanderPoint(pen, -1, 0, 0).x, wanderPoint(pen, -1, 0, 0).y); }
  assert.ok(toward < away);
  assert.ok(TEMPERAMENTS.lazy.wait > TEMPERAMENTS.greedy.wait);
});

test('the livestock class scores friendship, petting and manner', () => {
  const S = freshFarm(); S.day = 50;
  const of = (t) => { for (let n = 0; n < 500; n++) { const a = { kind: 'chicken', name: `H${n}`, love: 1000, pet: 50 }; if (temperOf(a) === t) return a; } };
  assert.equal(showScore(of('greedy')), 100 + SHOW.petted);
  assert.equal(showScore(of('friendly')), 100 + SHOW.petted + 5);
  assert.equal(showScore({ ...of('greedy'), pet: 0, love: 300 }), 30);
  assert.equal(showRank(110).label, 'Best in show'); assert.equal(showRank(0).gold, SHOW.ranks.at(-1).gold);
});

test('one animal shown a year, only at the fair, prize paid', () => {
  const S = freshFarm({ day: fairDay('Autumn'), time: 10 * 60 });
  S.chickens.push({ kind: 'chicken', name: 'Pepper', love: 800, pet: S.day, days: 0 });
  const gold = S.gold, r = enterShow('coop', 0);
  assert.ok(r, 'the fair is open');
  assert.equal(S.gold, gold + r.rank.gold);
  assert.equal(showEntry().name, 'Pepper');
  assert.equal(enterShow('coop', 0), null, 'once a year');
  S.day = fairDay('Autumn') + 1; assert.equal(enterShow('coop', 0), null, 'not after the fair');
  G.S = freshFarm();
});
