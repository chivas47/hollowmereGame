// 244: a story each (data/stories.js, systems/stories.js): told in order as hearts grow, a few days apart, kept in the
// save, and talked of afterwards by them and a friend. And the bouquet and the pendant, answered in their own words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { merge, newState } from '../src/core/state.js';
import { on } from '../src/core/events.js';
import { NPCS } from '../src/data/npcs.js';
import { STORIES, STORY, cleanStory } from '../src/data/stories.js';
import { ANSWERS, NOT_FOR_ME, CANDIDATES, BOUQUET } from '../src/data/romance.js';
import { MANNERS } from '../src/data/personality.js';
import { QUESTIONS } from '../src/data/conversations.js';
import { replyOf } from '../src/systems/conversations.js';
import { storyFor, tellStory, storyTold, talkOfStories } from '../src/systems/stories.js';
import { TURNS, DEEDS, ASK } from '../src/data/storyTurns.js';
import { ITEMS } from '../src/data/items.js';
import { TAVERN } from '../src/data/town.js';
import { CROPS } from '../src/data/crops.js';
import { FISH } from '../src/data/fish.js';
import { FORAGE } from '../src/data/forage.js';
import { storyToday, storyNeeds, helpStory, fits } from '../src/systems/stories.js';
import { GIFT_POINTS } from '../src/data/gifts.js';
import { NPCRT, startTalk, giveGift, giftTier } from '../src/systems/npcs.js';
import { saidLately, markSaid } from '../src/systems/said.js';
import { SAID, cleanSaid } from '../src/data/conversations.js';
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

// 248: your part in each story (data/storyTurns.js)
test('everyone has a way for you to help and something you did to talk about, in words nobody else uses', () => {
  assert.deepEqual(Object.keys(TURNS).sort(), Object.keys(STORIES).sort());
  const lines = new Set(Object.values(STORIES).flatMap((s) => [...s.beats, s.after, s.heard[1]])), needs = new Set();
  for (const [id, t] of Object.entries(TURNS)) {
    assert.ok(t.from >= 1 && t.from <= t.to && t.to < STORIES[id].beats.length, id);
    for (const l of [t.wish, t.thanks, t.end, t.after, t.heard, t.deed.line]) { assert.ok(l && !lines.has(l), `${id}: ${l}`); lines.add(l); assert.ok(!l.includes('\u2014') && l.length <= 200, `${id} ${l.length}: ${l}`); }
    assert.ok(t.needs && !needs.has(t.needs), id); needs.add(t.needs);
    for (const k of t.items) assert.ok(Object.keys(ITEMS).some((i) => fits({ items: [k] }, i)), `${id}: ${k}`);
    assert.equal(typeof DEEDS[t.deed.when], 'function', id); assert.ok(t.deed.from >= 1 && t.deed.from < STORIES[id].beats.length, id);
    assert.equal(DEEDS[t.deed.when](newState()), false, `${id}: ${t.deed.when} is true on a new farm`);
  }
  for (const [k, f] of Object.entries(DEEDS)) { assert.doesNotThrow(() => f({}), k); assert.ok(Object.values(TURNS).some((t) => t.deed.when === k), k); }
});

test('they say what is missing before the story goes on, and give you days to bring it', () => {
  for (const [id, t] of Object.entries(TURNS)) {
    const st = {}, S = newState(), heard = [];
    for (let day = 1; day < 90; day++) { const s = storyToday(id, st, 10, day, S); if (s) { s.tell(); heard.push([day, s.line]); } }
    const at = (l) => heard.find((x) => x[1] === l)?.[0];
    assert.deepEqual(heard.map((x) => x[1]).filter((l) => l !== t.wish), STORIES[id].beats, `${id}: whole without your help`);
    assert.equal(heard.filter((x) => x[1] === t.wish).length, 1, id);
    assert.ok(at(t.wish) > at(STORIES[id].beats[t.from - 1]), id);
    assert.ok(at(STORIES[id].beats[t.to]) - at(t.wish) >= STORY.gap, id);
  }
});

test('what you brought is remembered in the end, afterwards, by a friend, and in the save', () => {
  const S = newState(), st = S.npcs.bram; st.story = { n: 2, day: 1 };
  assert.equal(helpStory('bram', st, 'hardwood'), null, 'too early');
  st.story = { n: 4, day: 1 }; assert.equal(storyNeeds('bram', st), null, 'not told yet');
  storyToday('bram', st, 10, 2, S).tell(); assert.equal(storyNeeds('bram', st), TURNS.bram);
  assert.deepEqual(talkOfStories('bram', S.npcs), [TURNS.bram.wish]);
  assert.equal(helpStory('bram', st, 'stone'), null); assert.equal(helpStory('bram', st, 'hardwood'), TURNS.bram.thanks);
  assert.equal(helpStory('bram', st, 'hardwood'), null, 'once'); assert.equal(storyNeeds('bram', st), null);
  const s = storyToday('bram', st, 10, 6, S); assert.equal(s.line, TURNS.bram.end); s.tell();
  assert.deepEqual(talkOfStories('bram', S.npcs), [TURNS.bram.after]); assert.deepEqual(talkOfStories('tamsin', S.npcs), [TURNS.bram.heard]);
  assert.deepEqual(merge(JSON.parse(JSON.stringify(S))).npcs.bram.story, { n: 5, day: 6, asked: 2, helped: 'hardwood' });
  assert.deepEqual(cleanStory('bram', { n: 3, day: 2, asked: 'x', helped: 'nonsense', deed: -4 }), { n: 3, day: 2 });
});

test('something you did comes up once, whenever you did it, even after the story is over', () => {
  const S = newState(), st = S.npcs.tamsin; st.story = { n: 5, day: 10 };
  assert.equal(storyToday('tamsin', st, 10, 20, S), null);
  S.animals.push({ kind: 'cow', name: 'Moss' });
  assert.equal(storyToday('tamsin', st, 10, 10, S), null, 'not the day of a part');
  const s = storyToday('tamsin', st, 10, 20, S); assert.equal(s.line, TURNS.tamsin.deed.line); s.tell();
  assert.equal(storyToday('tamsin', st, 10, 30, S), null);
});

test('a gift that helps is thanked in their own words and never costs hearts, whatever their taste', () => {
  freshFarm(); const said = []; on('ui:talk', (e) => said.push(e.text));
  const n = NPCRT.find((r) => r.id === 'tavi'), st = G.S.npcs.tavi;
  Object.assign(st, { pts: 450, story: { n: 2, day: 1, asked: 2 }, gifted: 0, reward: true }); G.S.day = 3; G.S.bag.stone = 2;
  assert.equal(giftTier(n.def, 'stone'), 'disliked');
  giveGift(n, 'stone'); assert.equal(said.at(-1), TURNS.tavi.thanks); assert.equal(st.pts, 450 + GIFT_POINTS.liked);
  assert.equal(st.known.stone, 'disliked', 'their taste is what it was');
  giveGift(n, 'stone'); assert.notEqual(said.at(-1), TURNS.tavi.thanks); assert.equal(st.pts, 450 + GIFT_POINTS.liked + GIFT_POINTS.disliked);
});

// 250: the design holds without anybody having to play it to find out
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
test('requests are spread out: never two in two days, never more than a few waiting, whoever you talk to', () => {
  for (const helps of [true, false]) {
    const S = newState(), asks = [], deeds = {}; let most = 0;
    Object.assign(S, { boatFixed: true, cavernOpen: true, quarryBridge: true, earned: 1e6, questsDone: 50, mineDeepest: 60, spouse: 'x' });
    for (let day = 1; day < 224; day++) {
      for (const { id } of NPCS) {
        const st = S.npcs[id], was = { ...st.story }; storyToday(id, st, 10, day, S)?.tell();
        if (st.story?.asked !== was.asked) asks.push(day);
        if (st.story?.deed !== was.deed) deeds[day] = (deeds[day] || 0) + 1;
        if (helps && st.story?.asked && day - st.story.asked > 3) helpStory(id, st, Object.keys(ITEMS).find((k) => fits(TURNS[id], k)));
      }
      most = Math.max(most, NPCS.filter(({ id }) => storyNeeds(id, S.npcs[id]) && day - S.npcs[id].story.asked < ASK.fresh).length);
    }
    assert.equal(asks.length, NPCS.length, 'everyone gets to ask'); assert.ok(most <= ASK.most, `${most}`);
    for (let i = 1; i < asks.length; i++) assert.ok(asks[i] - asks[i - 1] >= ASK.gap, `${asks[i - 1]} ${asks[i]}`);
    assert.equal(Math.max(...Object.values(deeds)), 1);
    assert.ok(NPCS.every(({ id }) => storyTold(id, S.npcs[id])), 'and every story still ends');
  }
});

test('whatever is missing can be had in every season, from ordinary work or a shop', () => {
  // made or gathered all year by a farm that has got this far, or bought (data/town.js, the Lantern's menu)
  const always = new Set([...TAVERN.menu, 'stone', 'wood', 'hardwood', 'fiber', 'gel', 'quartz', 'geode', 'copperbar', 'ironbar', 'egg', 'wool', 'cloth', 'honey', 'seaglass', 'claysherd', 'minnow']);
  const now = (k, s) => always.has(k) || k.startsWith('jar_') || [CROPS[k]?.seasons || CROPS[k]?.season, FISH[k]?.seasons, FORAGE[k]?.season].flat().some((x) => x === s || x === 'all');
  for (const [id, t] of Object.entries(TURNS)) for (const s of SEASONS) assert.ok(Object.keys(ITEMS).some((k) => fits(t, k) && now(k, s)), `${id} in ${s}`);
});

test('helping shows: every changed line is about you, and the friend brings it up on the next quiet talk', () => {
  for (const [id, t] of Object.entries(TURNS)) {
    for (const k of ['end', 'after', 'heard']) assert.match(t[k], /\b(you|your|yours|friend brings)\b/i, `${id} ${k}`);
    const S = newState(), friend = STORIES[id].heard[0]; S.npcs[id].story = { n: 5, day: 10, asked: 2, helped: 'stone' };
    assert.equal(storyToday(friend, S.npcs[friend], 0, 10, S), null, 'not the same day');
    const s = storyToday(friend, S.npcs[friend], 0, 11, S); assert.equal(s.line, t.heard); s.tell();
    assert.notEqual(storyToday(friend, S.npcs[friend], 0, 12, S)?.line, t.heard, 'once');
    assert.equal(merge(JSON.parse(JSON.stringify(S))).npcs[id].story.spread, 11);
  }
});

test('turning up with it in your bag never ends the story before you can give it, and never stalls it for good', () => {
  const S = newState(), st = S.npcs.bram; st.story = { n: 4, day: 1, asked: 6 };
  assert.equal(storyToday('bram', st, 10, 12, S).line, STORIES.bram.beats[4], 'empty handed: it goes on');
  S.bag.hardwood = 1; assert.equal(storyToday('bram', st, 10, 12, S), null);
  assert.equal(storyToday('bram', st, 10, 6 + ASK.fresh, S).line, STORIES.bram.beats[4]);
});
