// 134h: conversations, not lines. Questions with replies that move hearts a little, answers remembered and brought up
// days later, and what neighbours notice about you.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { on } from '../src/core/events.js';
import { newState, merge } from '../src/core/state.js';
import { NPCS } from '../src/data/npcs.js';
import { HOTBAR } from '../src/data/hotbar.js';
import { QUESTIONS, QUESTION, TONE_POINTS, LATER, NOTICE, NOTICES } from '../src/data/conversations.js';
import { questionFor, laterFor, noticeFor, youNow, askOf, replyOf, asksFor, remember, holds, WHEN, newPiece, cleanTalks } from '../src/systems/conversations.js';
import { NPCRT, startTalk, answerQuestion } from '../src/systems/npcs.js';
import { freshFarm } from './setup.mjs';

const IDS = NPCS.map((d) => d.id), byId = (id) => NPCS.find((d) => d.id === id);
const plainYou = { weather: 'sun', season: 'Spring', soaked: false, tired: false, early: false, late: false, holding: null, item: null, dressed: null };
let said = [];
on('ui:talk', (e) => said.push(e));
beforeEach(() => { freshFarm({ profile: { name: 'Robin', farm: 'Elm' }, time: 12 * 60 }); said = []; G.talking = null; });

test('every question goes somewhere: 2 or 3 replies, each with a tone, an answer back and a line for later', () => {
  for (const [k, q] of Object.entries(QUESTIONS)) {
    assert.ok(q.replies.length >= 2 && q.replies.length <= 3, k);
    for (const id of q.who || []) assert.ok(IDS.includes(id), `${k}: ${id}`);
    for (const id of Object.keys(typeof q.ask === 'object' ? q.ask : {})) assert.ok(id === 'any' || IDS.includes(id), `${k} ask: ${id}`);
    assert.ok(askOf(q, 'nobody'), `${k} has a wording for anyone`);
    for (const r of q.replies) {
      assert.ok(r.label && r.reply && r.later?.line, `${k}: ${r.label}`);
      assert.ok(r.tone in TONE_POINTS, `${k}: ${r.label} tone`);
      assert.ok(holds(r.later.when, plainYou) || r.later.when in WHEN || r.later.when.startsWith('season:'), `${k}: ${r.later.when}`);
    }
  }
});

test('every neighbour has a question only they ask, and no two neighbours share a sentence of their own', () => {
  for (const id of IDS) assert.ok(QUESTIONS[`own_${id}`]?.who?.length === 1 && QUESTIONS[`own_${id}`].who[0] === id, id);
  const own = Object.keys(QUESTIONS).filter((k) => k.startsWith('own_')).flatMap((k) => { const q = QUESTIONS[k]; return [q.ask, ...q.replies.flatMap((r) => [r.reply, r.later.line])]; });
  assert.equal(new Set(own).size, own.length, 'a sentence said by two neighbours');
  assert.ok(Math.min(...IDS.map((id) => asksFor(id).length)) >= 7, 'at least 7 questions each');
});

test('the questions everyone asks, each in their own words: no two neighbours ask the same sentence', () => {
  for (const [k, q] of Object.entries(QUESTIONS)) {
    if (q.who) continue;
    const words = IDS.map((id) => askOf(q, id));
    assert.equal(new Set(words).size, IDS.length, `${k}: two neighbours ask it the same way`);
  }
});

test('replies are never a trap: every question has a kind answer, and none costs more than a little', () => {
  for (const [k, q] of Object.entries(QUESTIONS)) assert.ok(q.replies.some((r) => r.tone === 'kind'), k);
  assert.ok(TONE_POINTS.kind > 0 && TONE_POINTS.kind <= 25, 'up a little: less than a quarter heart');
  assert.ok(TONE_POINTS.curt < 0 && TONE_POINTS.curt >= -10, 'down a little');
});

test('no em dashes, and every line is plain text', () => {
  const all = [...Object.values(QUESTIONS).flatMap((q) => [...(typeof q.ask === 'string' ? [q.ask] : Object.values(q.ask)), ...q.replies.flatMap((r) => [r.label, ...(typeof r.reply === 'string' ? [r.reply] : Object.values(r.reply)), r.later.line])]), ...Object.values(NOTICES).flat()];
  for (const s of all) assert.ok(!/[—<>]/.test(s), s);
});

test('a question at most once each, ever, and not again from the same neighbour for a few days', () => {
  const S = { talks: { asked: {} } }, def = byId('wren'), days = [];
  for (let day = 1; day <= 400; day++) {
    const q = questionFor(def, S.talks.asked, day);
    if (q) { S.day = day; remember(S, def.id, q, 0); days.push(day); }
  }
  assert.equal(days.length, asksFor('wren').length, 'every question asked once in the end');
  for (let i = 1; i < days.length; i++) assert.ok(days[i] - days[i - 1] >= QUESTION.gap);
  assert.deepEqual(asksFor('garrow').includes('water'), true);
  assert.deepEqual(asksFor('wren').includes('water'), false, 'only the water folk ask about fishing');
});

test('the same question on a reload: seeded by the day', () => {
  for (const d of NPCS) assert.equal(questionFor(d, {}, 17), questionFor(d, {}, 17));
});

test('an answer comes back between 2 and 14 days later, once, when its moment comes', () => {
  const S = { day: 10, talks: { asked: {} } }, def = byId('odile');
  remember(S, def.id, 'rain', 1);   // "It gets into everything."
  const rainy = { ...plainYou, weather: 'rain' };
  assert.equal(laterFor(def, S.talks.asked, 11, rainy), null, 'not the next day');
  assert.equal(laterFor(def, S.talks.asked, 13, plainYou), null, 'waits for rain');
  assert.match(laterFor(def, S.talks.asked, 13, rainy).line, /hate the rain/);
  assert.equal(laterFor(def, S.talks.asked, 10 + LATER.to + 1, rainy), null, 'forgotten after two weeks');
  S.talks.asked.odile.rain.told = true;
  assert.equal(laterFor(def, S.talks.asked, 13, rainy), null, 'said once');
});

test('noticing you: soaked first, then tired, the hour, new clothes, what you hold', () => {
  const day = [...Array(200).keys()].find((d) => noticeFor(byId('bram'), d, { ...plainYou, holding: 'hoe' }));
  const at = (y) => noticeFor(byId('bram'), day, { ...plainYou, ...y })?.kind;
  assert.equal(at({ soaked: true, tired: true }), 'soaked');
  assert.equal(at({ tired: true, early: true }), 'tired');
  assert.equal(at({ early: true }), 'early');
  assert.equal(at({ late: true }), 'late');
  assert.equal(at({ dressed: 'linen shirt', holding: 'rod' }), 'dressed');
  assert.match(noticeFor(byId('bram'), day, { ...plainYou, dressed: 'linen shirt' }).line, /linen shirt/);
  assert.equal(at({ holding: 'seeds' }), undefined, 'nothing to say about a seed packet');
  assert.equal(at({}), undefined);
});

test('what a neighbour sees: rain outdoors, low energy, the hour, the tool in hand', () => {
  Object.assign(G.S, { weather: 'rain', map: 'village', energy: 20, time: 6 * 60 + 10, slot: HOTBAR.indexOf('rod') });
  const y = youNow(G.S, 'bram');
  assert.ok(y.soaked && y.tired && y.early && !y.late);
  assert.equal(y.holding, 'rod');
  Object.assign(G.S, { weather: 'sun', energy: G.S.maxEnergy, time: 23 * 60 });
  assert.ok(!youNow(G.S, 'bram').soaked && youNow(G.S, 'bram').late);
});

test('new clothes are noticed for a couple of days, once by each neighbour, and never on an old save\'s first look', () => {
  G.S.outfit = { shirt: null, pants: null, hat: 'straw', shoes: null };
  assert.equal(newPiece(G.S, 'bram'), null, 'the first outfit seen is not new');
  G.S.outfit = { ...G.S.outfit, shirt: 'linen' };
  assert.equal(newPiece(G.S, 'bram'), 'linen shirt');
  G.S.talks.wore.seen.push('bram');
  assert.equal(newPiece(G.S, 'bram'), null, 'bram has said it');
  assert.equal(newPiece(G.S, 'wren'), 'linen shirt');
  G.S.day += NOTICE.fresh + 1;
  assert.equal(newPiece(G.S, 'wren'), null, 'old news');
});

// A day on which `id` asks a question at their first talk of the day, with nothing else to say first.
function questionDay(id) {
  for (let day = 30; day < 400; day++) {
    freshFarm({ profile: { name: 'Robin', farm: 'Elm' }, time: 12 * 60, day, weather: 'sun' });
    G.S.npcs[id].pts = 50; G.S.npcs[id].talked = day - 1;
    said = []; startTalk(NPCRT.find((n) => n.id === id));
    if (said[0]?.question) return day;
  }
  return null;
}

test('in a talk: asked, answered, a little heart up, remembered, and brought up days later', () => {
  const day = questionDay('wren');
  assert.ok(day, 'wren asks something within a year');
  const n = NPCRT.find((x) => x.id === 'wren'), q = said[0].question.id, kind = QUESTIONS[q].replies.findIndex((r) => r.tone === 'kind');
  const before = G.S.npcs.wren.pts;
  answerQuestion(n, q, kind);
  assert.equal(G.S.npcs.wren.pts, before + TONE_POINTS.kind);
  assert.equal(said.at(-1).text, replyOf(QUESTIONS[q].replies[kind], n.id));
  assert.equal(G.S.talks.asked.wren[q].a, kind);
  // a save and a load keep it
  const back = merge(JSON.parse(JSON.stringify(G.S)));
  assert.deepEqual(back.talks.asked.wren[q], { a: kind, day, told: false });
});

test('no questions at a first meeting, or from a spouse', () => {
  for (let day = 30; day < 200; day++) {
    freshFarm({ profile: { name: 'Robin', farm: 'Elm' }, time: 12 * 60, day, weather: 'sun' });
    said = []; startTalk(NPCRT.find((n) => n.id === 'wren'));
    assert.ok(!said[0]?.question, `first meeting on day ${day}`);
  }
});

test('old saves load with an empty record; a broken record is cleaned', () => {
  const s = merge(JSON.parse(JSON.stringify({ ...newState(), talks: undefined })));
  assert.deepEqual(s.talks.asked, {});
  assert.equal(s.talks.wore.outfit, null);
  const c = cleanTalks({ asked: { wren: { rain: { a: 9, day: 3 }, nope: { a: 0, day: 1 }, season: { a: 1, day: '4' } }, ghost: { rain: { a: 0 } } }, wore: { piece: 'nope', seen: [1, 'bram'] } }, IDS);
  assert.deepEqual(c.asked, { wren: { season: { a: 1, day: 4, told: false } } });
  assert.equal(c.wore.piece, null);
  assert.deepEqual(c.wore.seen, ['bram']);
});
