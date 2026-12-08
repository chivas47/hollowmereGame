// Roadmap 147: the neighbours talk about your animals. A showing at the Grange Fair is the next day's news (Tamsin for
// every rank, the rest for a Best in show, a Blue ribbon only on a quiet day); now and then Tamsin, Pip and Kit say
// something about one of your animals by name, in words that fit its temperament; no one else does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { enterShow, talkedOfAnimals } from '../src/systems/show.js';
import { yesterday } from '../src/systems/news.js';
import { topicFor } from '../src/systems/topics.js';
import { temperOf } from '../src/systems/livestock.js';
import { ANIMAL_TALK, SHOW_NEWS, SHOW, TEMPER_KEYS } from '../src/data/temperament.js';
import { FESTIVALS } from '../src/data/festivals.js';
import { NPCS } from '../src/data/npcs.js';
import { freshFarm } from './setup.mjs';

const def = (id) => NPCS.find((d) => d.id === id);
const fairDay = 2 * 28 + FESTIVALS.find((f) => f.key === 'grangefair').day;
const say = (id, day, ctx = {}) => topicFor(def(id), { day, date: { season: 'Autumn', d: 20 }, weather: 'sun', tomorrow: null, npcs: NPCS, ...ctx });

test('showing an animal is the next day\'s news, and Tamsin has a word for it', () => {
  const S = freshFarm({ day: fairDay, time: 10 * 60 });
  S.chickens.push({ kind: 'chicken', name: 'Pepper', love: 1000, pet: S.day, days: 0 });
  const r = enterShow('coop', 0);
  emit('day:end', { payout: 0 }); S.day++;
  assert.deepEqual(yesterday(S).show, { name: 'Pepper', kind: 'chicken', rank: r.rank.key });
  assert.match(say('tamsin', S.day, { news: yesterday(S) }), /Pepper/);
  G.S = freshFarm();
});

test('a Best in show is talked of by everyone; a Blue ribbon on a quiet day; the lesser ranks by Tamsin alone', () => {
  const news = (rank) => ({ show: { name: 'Pepper', kind: 'chicken', rank } });
  const others = NPCS.filter((n) => n.id !== 'tamsin');
  for (const rank of SHOW.ranks.map((x) => x.key)) assert.match(say('tamsin', 30, { news: news(rank) }), /Pepper/, rank);
  assert.ok(others.every((n) => /Pepper/.test(say(n.id, 30, { news: news('best') }) || '')), 'best: everyone');
  let blue = 0;
  for (let d = 0; d < 40; d++) if (/Pepper/.test(say('odile', d, { news: news('blue') }) || '')) blue++;
  assert.ok(blue > 0 && blue < 40, `blue: now and then (${blue} of 40)`);
  for (const rank of ['red', 'kind']) assert.ok(others.every((n) => !/Pepper/.test(say(n.id, 30, { news: news(rank) }) || '')), rank);
});

test('Tamsin, Pip and Kit talk about your animals by name now and then, in words for their temperament', () => {
  const S = freshFarm();
  S.animals.push({ kind: 'cow', name: 'Bess', love: 0, days: 0 });
  const animals = talkedOfAnimals(S);
  assert.deepEqual(animals, [{ name: 'Bess', kind: 'cow', temper: temperOf(S.animals[0]) }]);
  for (const id of ANIMAL_TALK.who) {
    let heard = 0;
    for (let d = 0; d < 60; d++) { const l = say(id, d, { animals }); if (/Bess/.test(l || '')) { heard++; assert.doesNotMatch(l, /[{}]/); } }
    assert.ok(heard > 0 && heard < 30, `${id}: ${heard} of 60`);
  }
  for (const n of NPCS.filter((x) => !ANIMAL_TALK.who.includes(x.id))) for (let d = 0; d < 30; d++) assert.doesNotMatch(say(n.id, d, { animals }) || '', /Bess/, n.id);
  assert.equal(say('tamsin', 3), say('tamsin', 3, { animals: [] }), 'no animals, nothing said');
});

test('every animal and show line fills in and starts as a sentence', () => {
  for (const pool of [ANIMAL_TALK.tamsin, ANIMAL_TALK.shared]) for (const t of TEMPER_KEYS) assert.ok(pool[t], t);
  const lines = [...Object.values(ANIMAL_TALK.tamsin), ...Object.values(ANIMAL_TALK.shared), ...Object.values(SHOW_NEWS.tamsin), ...SHOW_NEWS.best, ...SHOW_NEWS.blue];
  for (const l of lines) {
    const out = l.replace(/\{name\}/g, 'Bess').replace(/\{kind\}/g, 'cow');
    assert.doesNotMatch(out, /[{}—]/, l); assert.match(out, /^[A-Z]/, l);
  }
  for (const r of SHOW.ranks) assert.ok(SHOW_NEWS.tamsin[r.key], r.key);
});
