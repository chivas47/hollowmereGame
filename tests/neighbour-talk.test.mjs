// 134g: neighbours talk to each other. Friends who meet walking stop and chat with picture bubbles, others say hello
// in passing, a line you can overhear, tag on the green, and light rain's walks with a friend under one umbrella.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { NPCS } from '../src/data/npcs.js';
import { EMOTES } from '../src/data/emotes.js';
import { TALK_LINES, MEET } from '../src/data/neighbourTalk.js';
import { RAINWEAR } from '../src/data/wardrobe.js';
import { scheduleFor, rainDay, sharedWalks } from '../src/data/schedules.js';
import { NPCRT } from '../src/systems/npcs.js';
import { emoteOf } from '../src/systems/emotes.js';
import { BUBBLE, topicsFor, pickTopic, newsLine, lineFor, close, tick, chats, chatOf, clearTalk } from '../src/systems/neighbourTalk.js';
import { freshFarm } from './setup.mjs';

beforeEach(() => { freshFarm({ profile: { name: 'Robin', farm: 'Elm' } }); clearTalk(); G.cut = null; G.talking = null; });

test('every topic has a picture bubble, and every bubble is an emote that can be drawn', () => {
  for (const k of [...Object.keys(TALK_LINES).filter((k) => k !== 'news'), 'news']) assert.ok(EMOTES[BUBBLE[k]], k);
  assert.ok(EMOTES.hello);
});

test('topics: the weather always, the festival only when there is one, your news only the day after', () => {
  const plain = topicsFor({ weather: 'rain' }).map(([k]) => k);
  assert.deepEqual(plain, ['rain', 'food', 'you']);
  assert.ok(topicsFor({ weather: 'sun', fest: { name: 'Fair' } }).some(([k]) => k === 'fest'));
  assert.ok(topicsFor({ weather: 'sun', news: { donated: 1 } }).some(([k]) => k === 'news'));
  assert.ok(!topicsFor({ weather: 'sun', news: { shipped: 10, donated: 0, helped: [], skills: [] } }).some(([k]) => k === 'news'), 'a small day is no news');
  assert.equal(pickTopic([['a', 1], ['b', 1]], 0.2), 'a');
  assert.equal(pickTopic([['a', 1], ['b', 1]], 0.7), 'b');
});

test('gossip names you and what you did, the biggest news first', () => {
  assert.equal(newsLine(null), null);
  assert.match(newsLine({ wed: 'nell', won: 'fair' }, 'Robin'), /Robin and Nell/);
  assert.match(newsLine({ helped: ['wren'] }, 'Robin'), /Robin helped Wren/);
  assert.match(newsLine({ skills: ['fishing'] }, 'Robin'), /fishing/);
  assert.match(lineFor('news', 0, { farmer: 'Robin', news: { donated: 2 } }), /Robin/);
  for (const k of Object.keys(TALK_LINES)) if (k !== 'news') assert.ok(!lineFor(k, 0.99, { farmer: 'Robin' }).includes('{'), k);
});

const place = (id, map, tx, ty, moving = true) => Object.assign(NPCRT.find((n) => n.id === id), { map, x: tx * T + 8, y: ty * T + 8, visible: true, moving, hold: 0, block: { map, path: [[tx, ty]] } });

test('two friends walking past each other stop, face each other and chat in turn; then walk on', () => {
  G.S.map = 'village';
  NPCRT.forEach((n) => Object.assign(n, { visible: false, moving: false, hold: 0 }));
  const a = place('ines', 'village', 10, 15), b = place('nell', 'village', 11, 15);
  let met = false;
  for (let i = 0; i < 40 && !met; i++) { clearTalk(); place('ines', 'village', 10, 15); place('nell', 'village', 11, 15); tick(0.1); met = chats.size > 0; }
  assert.ok(met, 'they stop (a chance each meeting)');
  assert.ok(a.hold > 0 && b.hold > 0 && !a.moving && !b.moving);
  assert.equal(a.holdDir, 'right'); assert.equal(b.holdDir, 'left');
  for (let s = 0; s < 3; s += 0.1) tick(0.1);
  const c = chatOf('ines');
  assert.ok(c && c.line && BUBBLE[c.topic], 'a topic and a line');
  assert.ok(emoteOf(c.speaker)?.kind.startsWith('talk_'), 'the speaker shows the topic');
  for (let s = 0; s < MEET.stop[1] + 1; s += 0.1) tick(0.1);
  assert.equal(chats.size, 0); assert.equal(a.hold, 0);
  place('ines', 'village', 10, 15); place('nell', 'village', 11, 15); tick(0.1);
  assert.equal(chats.size, 0, 'not again straight away');
});

test('two who are not friends say hello in passing, once a day, and never stop', () => {
  G.S.map = 'village';
  NPCRT.forEach((n) => Object.assign(n, { visible: false, moving: false, hold: 0 }));
  place('hob', 'village', 10, 15); place('pell', 'village', 11, 16);
  tick(0.1);
  assert.equal(chats.size, 0);
  assert.ok(!NPCRT.find((n) => n.id === 'hob').hold);
});

test('nothing happens on maps no farmer is on', () => {
  G.S.map = 'farm';
  NPCRT.forEach((n) => Object.assign(n, { visible: false, moving: false, hold: 0 }));
  for (let i = 0; i < 40; i++) { place('ines', 'village', 10, 15); place('nell', 'village', 11, 15); tick(0.1); }
  assert.equal(chats.size, 0);
});

test('close: within reach on one map, never on the same tile', () => {
  assert.ok(close({ map: 'v', tx: 1, ty: 1 }, { map: 'v', tx: 3, ty: 2 }, 2));
  assert.ok(!close({ map: 'v', tx: 1, ty: 1 }, { map: 'v', tx: 1, ty: 1 }, 2));
  assert.ok(!close({ map: 'v', tx: 1, ty: 1 }, { map: 't', tx: 1, ty: 2 }, 2));
});

test('tag: on weekdays Kit chases Pip round the green for an hour', () => {
  const kit = NPCS.find((n) => n.id === 'kit');
  for (const day of [1, 2, 3, 4, 5]) {
    const tag = scheduleFor(kit, day).find((b) => b.tag);
    assert.ok(tag, `day ${day}`);
    assert.equal(tag.with, 'pip'); assert.equal(tag.map, 'village');
  }
  assert.ok(!scheduleFor(kit, 6).some((b) => b.tag) && !scheduleFor(kit, 7).some((b) => b.tag), 'not at the weekend');
});

test('in light rain a walk with a friend goes ahead under the umbrella of the one in front', () => {
  const def = (id) => NPCS.find((n) => n.id === id);
  let walks = 0, saved = 0;
  for (let day = 1; day <= 28; day++) {
    const all = sharedWalks(NPCS, day);
    for (const w of all) {
      walks++;
      assert.ok(RAINWEAR[w.lead].umbrella);
      const kept = (list) => list.some((b) => b.with === w.lead && b.from === w.from);
      assert.ok(kept(rainDay(w.who, scheduleFor(def(w.who), day), all)), `${w.who} goes, day ${day}`);
      assert.ok(rainDay(w.lead, scheduleFor(def(w.lead), day), all).some((b) => b.map === w.map && b.from < w.to && b.to > w.from), `${w.lead} too`);
      if (!kept(rainDay(w.who, scheduleFor(def(w.who), day)))) saved++;   // indoors without it (a storm)
    }
  }
  assert.ok(walks > 0 && saved > 0, `${walks} walks, ${saved} that only go ahead under the umbrella`);
});
