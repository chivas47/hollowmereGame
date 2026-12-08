// Roadmap 143: the valley remembers. Milestones are written down the morning after, talked of that day and remembered
// after a week; a beaten guardian is carved by Aurel once; an old save's milestones are written quietly; festival wins
// are counted once a day; the untouched old wing is noticed in year two.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { newState, merge } from '../src/core/state.js';
import { checkValley, valleyTalk, facts } from '../src/systems/valley.js';
import { topicFor, milestoneLine } from '../src/systems/topics.js';
import { yesterday } from '../src/systems/news.js';
import { MILESTONES, BOSSES, VALLEY, NEGLECT, statueKey } from '../src/data/valley.js';
import { PLACEABLES } from '../src/data/crafting.js';
import { NPCS } from '../src/data/npcs.js';
import { freshFarm } from './setup.mjs';

const def = (id) => NPCS.find((d) => d.id === id);
const night = () => { emit('day:end', { payout: 0 }); G.S.day++; checkValley(G.S); };   // the morning's check, without the rest of the morning
const say = (id, day, news, valley) => topicFor(def(id), { day, date: { season: 'Spring', d: 9 }, weather: 'sun', tomorrow: null, npcs: NPCS, news, valley });

test('a new farm has reached nothing, and its first check writes nothing', () => {
  const S = freshFarm();
  assert.deepEqual(checkValley(S), []);
  assert.deepEqual(S.valley.got, {}); assert.equal(S.valley.seeded, true);
});

test('beating a guardian: news the next day, a statue from Aurel once, a memory after a week', () => {
  const S = freshFarm(); S.day = 10; checkValley(S);
  S.slain.rootgnawer = 1;
  night();
  assert.equal(S.valley.got.boss_rootgnawer, 11);
  assert.deepEqual(yesterday(S).milestones, ['boss_rootgnawer']);
  assert.equal(S.kit[statueKey('rootgnawer')], 1);
  const hale = say('hale', S.day, yesterday(S), valleyTalk(S));
  assert.match(hale, /the Rootgnawer down/);
  const odile = say('odile', S.day, yesterday(S), valleyTalk(S));
  assert.match(odile, /Rootgnawer/); assert.doesNotMatch(odile, /\{/);
  S.slain.rootgnawer = 2; night();
  assert.equal(S.kit[statueKey('rootgnawer')], 1, 'carved once, however often it falls');
  assert.equal(valleyTalk(S).memories.length, 0, 'not a memory yet');
  S.day += VALLEY.memoryAfter;
  assert.deepEqual(valleyTalk(S).memories, ['boss_rootgnawer']);
  let heard = 0;
  for (let d = 0; d < 60; d++) if (/Rootgnawer/.test(say('odile', S.day + d, null, valleyTalk(S)) || '')) heard++;
  assert.ok(heard > 0 && heard < 30, `remembered now and then, not every day (${heard} of 60)`);
});

test('an old save writes what it has already reached quietly, and still gets its statues', () => {
  const old = { ...newState(), day: 200, earned: 300000, spouse: 'ines', slain: { tombking: 1, mossmother: 3 } };
  delete old.valley;
  G.S = merge(old);
  assert.equal(G.S.valley.seeded, false);
  G.S.news = { day: 199, yesterday: {}, today: G.S.news.today };
  checkValley(G.S);
  assert.equal(G.S.valley.got.rich, 0); assert.equal(G.S.valley.got.wed, 0); assert.equal(G.S.valley.got.boss_tombking, 0);
  assert.equal(yesterday(G.S).milestones, undefined, 'no news for what happened long ago');
  assert.equal(G.S.kit[statueKey('tombking')], 1); assert.equal(G.S.kit[statueKey('mossmother')], 1);
  assert.ok(valleyTalk(G.S).memories.includes('rich'), 'but it is remembered');
});

test('the valley record survives a save and a load', () => {
  const S = freshFarm(); S.valley = { got: { rich: 40 }, carved: ['rimehorn'], wins: 2, winDay: 30, seeded: true };
  const back = merge(JSON.parse(JSON.stringify(S)));
  assert.deepEqual(back.valley, S.valley);
});

test('festival top prizes are counted once a day, and three make a champion', () => {
  const S = freshFarm(); S.day = 20; checkValley(S);
  for (let i = 0; i < 3; i++) { S.news = { day: S.day - 1, yesterday: { won: 'egg' }, today: S.news.today }; checkValley(S); checkValley(S); S.day += 30; }
  assert.equal(S.valley.wins, 3);
  assert.ok('champion' in S.valley.got);
});

test('a Best in show counts as a festival win, and the fair counts once however much it wins', () => {
  const S = freshFarm(); S.day = 20; checkValley(S);
  const morning = (y) => { S.news = { day: S.day - 1, yesterday: y, today: S.news.today }; checkValley(S); S.day += 30; };
  morning({ show: { name: 'Pepper', kind: 'chicken', rank: 'best' } });
  assert.equal(S.valley.wins, 1, 'Best in show is a win');
  morning({ show: { name: 'Pepper', kind: 'chicken', rank: 'blue' } });
  assert.equal(S.valley.wins, 1, 'a ribbon is not');
  morning({ won: 'grangefair', show: { name: 'Pepper', kind: 'chicken', rank: 'best' } });
  assert.equal(S.valley.wins, 2, 'the display and the class on one day: one win');
  morning({ show: { name: 'Bess', kind: 'cow', rank: 'best' } });
  assert.ok('champion' in S.valley.got, 'three wins make a champion');
});

test('your spouse does not remember your wedding to you as gossip', () => {
  const S = freshFarm({ spouse: 'ines' });
  const fill = valleyTalk(S).fill;
  assert.equal(milestoneLine(def('ines'), ['wed'], 'memory', fill), null);
  assert.match(milestoneLine(def('odile'), ['wed'], 'memory', fill), /Ines/);
});

test('after a divorce the wedding is no longer remembered', () => {
  const S = freshFarm({ spouse: 'ines', day: 100 }); S.valley.got.wed = 50; S.valley.seeded = true;
  assert.ok(valleyTalk(S).memories.includes('wed'));
  S.spouse = null;
  assert.ok(!valleyTalk(S).memories.includes('wed'));
});

test('the old wing left untouched is noticed in year two by those who care', () => {
  const S = freshFarm(); S.day = VALLEY.neglectDay - 1;
  assert.equal(valleyTalk(S).neglected, false);
  S.day = VALLEY.neglectDay;
  assert.equal(valleyTalk(S).neglected, true);
  let said = 0;
  for (let d = 0; d < 40; d++) if (say('aurel', S.day + d, null, valleyTalk(S)) === NEGLECT.aurel) said++;
  assert.ok(said > 0);
  S.restore.bundles.spring = true;
  assert.equal(valleyTalk(S).neglected, false, 'one bundle is a start');
});

test('every milestone line fills in for every neighbour', () => {
  const fill = { spouse: 'Ines', spouseId: 'ines', child: 'Wren', skill: 'fishing' };
  for (const m of MILESTONES) for (const n of NPCS) for (const kind of ['news', 'memory']) {
    const l = milestoneLine(n, [m.id], kind, fill);
    if (l) { assert.doesNotMatch(l, /[{}—]/, `${m.id} ${kind} ${n.id}`); assert.match(l, /^[A-Z"]/, `${m.id} ${kind} ${n.id}: ${l}`); }
  }
  for (const m of MILESTONES) for (const id of Object.keys(m.by || {})) assert.ok(def(id), `${m.id}: ${id} is a neighbour`);
  for (const id of [...VALLEY.neglectWho, ...Object.keys(NEGLECT)]) assert.ok(def(id), id);
});

test('every guardian has a milestone and a statue to place', () => {
  assert.ok(BOSSES.length >= 9);
  for (const k of BOSSES) {
    assert.ok(MILESTONES.some((m) => m.id === `boss_${k}`), k);
    assert.equal(PLACEABLES[statueKey(k)]?.kind, 'decor', k);
  }
  assert.equal(facts(freshFarm()).museumAll > 0, true);
});
