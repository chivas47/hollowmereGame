// 244: a story each (data/stories.js, systems/stories.js): told in order as hearts grow, a few days apart, kept in the
// save, and talked of afterwards by them and a friend. And the bouquet and the pendant, answered in their own words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { merge, newState } from '../src/core/state.js';
import { on } from '../src/core/events.js';
import { NPCS } from '../src/data/npcs.js';
import { STORIES, STORY } from '../src/data/stories.js';
import { ANSWERS, NOT_FOR_ME, CANDIDATES, BOUQUET } from '../src/data/romance.js';
import { MANNERS } from '../src/data/personality.js';
import { QUESTIONS } from '../src/data/conversations.js';
import { replyOf } from '../src/systems/conversations.js';
import { storyFor, tellStory, storyTold, talkOfStories, cleanStory } from '../src/systems/stories.js';
import { NPCRT, startTalk, giveGift } from '../src/systems/npcs.js';
import { SAID, saidLately, markSaid, cleanSaid } from '../src/systems/said.js';
import { ownLine } from '../src/systems/topics.js';
import { freshFarm } from './setup.mjs';

test('everyone has a story, whole, in words nobody else uses, and a friend who talks of it', () => {
  assert.deepEqual(Object.keys(STORIES).sort(), NPCS.map((n) => n.id).sort());
  const lines = new Set();
  for (const [id, s] of Object.entries(STORIES)) {
    assert.equal(s.beats.length, STORY.hearts.length, id);
    assert.ok(s.heard[0] !== id && STORIES[s.heard[0]], `${id}: ${s.heard[0]}`);
    for (const l of [...s.beats, s.after, s.heard[1]]) { assert.ok(l && !lines.has(l), `${id}: ${l}`); lines.add(l); assert.ok(!l.includes('\u2014'), l); }
  }
});

test('told in order: each part waits for its hearts and a few days', () => {
  const st = { story: { n: 0, day: 0 } };
  assert.equal(storyFor('bram', st, 0, 3), null, 'not to a stranger');
  assert.equal(storyFor('bram', st, 10, 3), STORIES.bram.beats[0]); tellStory(st, 3);
  assert.equal(storyFor('bram', st, 10, 3 + STORY.gap - 1), null, 'not the next day');
  assert.equal(storyFor('bram', st, 1, 30), null, 'nor before you are closer');
  for (let i = 1; i < STORY.hearts.length; i++) { const d = 3 + i * STORY.gap; assert.equal(storyFor('bram', st, STORY.hearts[i], d), STORIES.bram.beats[i]); tellStory(st, d); }
  assert.ok(storyTold('bram', st)); assert.equal(storyFor('bram', st, 14, 200), null);
  const all = Object.fromEntries(NPCS.map((n) => [n.id, { story: { n: 0, day: 0 } }])); all.bram = st;
  assert.deepEqual(talkOfStories('bram', all), [STORIES.bram.after]);
  assert.deepEqual(talkOfStories('tamsin', all), [STORIES.bram.heard[1]]);
  assert.deepEqual(talkOfStories('pip', all), []);
});

test('the save keeps it; an old or broken one starts at the beginning', () => {
  const s = newState(); s.npcs.nell.story = { n: 2, day: 9 };
  assert.deepEqual(merge(JSON.parse(JSON.stringify(s))).npcs.nell.story, { n: 2, day: 9 });
  delete s.npcs.nell.story; assert.deepEqual(merge(JSON.parse(JSON.stringify(s))).npcs.nell.story, undefined);
  assert.deepEqual(cleanStory('nell', { n: 99, day: 'x' }), { n: STORIES.nell.beats.length, day: 0 });
});

test('small talk does not come round again while you remember it, whatever the day, and the save keeps that', () => {
  freshFarm(); const said = []; const def = NPCS.find((d) => d.id === 'hale'), n = NPCRT.find((r) => r.id === 'hale'), st = G.S.npcs.hale;
  on('ui:talk', (e) => said.push(e.text)); st.pts = 250; st.scenes = [2, 4, 6, 8, 10]; st.story = { n: 5, day: 0 };
  for (let day = 30; day < 34; day++) { Object.assign(G.S, { day, weather: 'sun', time: 12 * 60 }); st.pts = 250; startTalk(n); startTalk(n); }
  G.talking = null;
  assert.equal(new Set(said).size, said.length, said.join(' | '));
  assert.ok(st.said.length && st.said.length <= SAID.keep);
  assert.deepEqual(merge(JSON.parse(JSON.stringify(G.S))).npcs.hale.said, st.said);
  assert.deepEqual(cleanSaid(['x', 4, null]), [4]);
  const full = { said: [] }; const first = ownLine(def, 1, 5, 0); markSaid(full, first);
  assert.notEqual(ownLine(def, 1, 5, 0, saidLately(full)), first);
});

test('talking twice always brings the part that is due, once', () => {
  freshFarm(); const said = []; on('ui:talk', (e) => said.push(e.text));
  Object.assign(G.S, { day: 10, weather: 'sun', time: 12 * 60 });
  const n = NPCRT.find((r) => r.id === 'garrow'); G.S.npcs.garrow.pts = 150; G.S.npcs.garrow.talked = 9;
  startTalk(n); startTalk(n); startTalk(n); G.talking = null;
  assert.equal(said.filter((t) => t.includes(STORIES.garrow.beats[0])).length, 1);
  assert.equal(G.S.npcs.garrow.story.n, 1);
});

test('a bouquet and a pendant are answered in their own words', () => {
  assert.deepEqual(Object.keys(ANSWERS).sort(), [...CANDIDATES].sort());
  const all = Object.values(ANSWERS).flatMap((a) => ['yes', 'again', 'early', 'marry', 'notYet', 'noRoom'].map((k) => a[k]));
  assert.ok(all.every(Boolean)); assert.equal(new Set(all).size, all.length);
  for (const k of ['bouquet', 'pendant']) for (const m of MANNERS) assert.ok(NOT_FOR_ME[k][m], `${k} ${m}`);
  freshFarm(); const said = []; on('ui:talk', (e) => said.push(e.text)); G.S.bag.bouquet = 2;
  const n = NPCRT.find((r) => r.id === 'corvin');
  giveGift(n, 'bouquet'); G.S.npcs.corvin.pts = BOUQUET.hearts * 100; giveGift(n, 'bouquet'); giveGift(n, 'bouquet');
  assert.deepEqual(said, [ANSWERS.corvin.early, ANSWERS.corvin.yes, ANSWERS.corvin.again]);
  assert.equal(G.S.bag.bouquet, 1);
  giveGift(NPCRT.find((r) => r.id === 'hob'), 'bouquet'); assert.equal(said.at(-1), NOT_FOR_ME.bouquet.warm);
});

test('a question anyone may ask is answered in their own manner', () => {
  for (const [k, q] of Object.entries(QUESTIONS)) for (const r of q.replies) for (const n of NPCS) assert.equal(typeof replyOf(r, n.id), 'string', k);
  const r = QUESTIONS.rain.replies[0];
  assert.equal(new Set(['ines', 'bram', 'pip', 'hester'].map((id) => replyOf(r, id))).size, 4);
});
