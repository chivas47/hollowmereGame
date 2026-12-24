// 247: neighbours who meet on purpose (data/meetings.js, systems/meetings.js): they turn up, talk it through once a
// day when you are near enough to hear, and nobody is left waiting for someone who cannot come.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { T, TICK } from '../src/core/constants.js';
import { on } from '../src/core/events.js';
import { NPCS } from '../src/data/npcs.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { MEETINGS, LINE_MAX, MEETING } from '../src/data/meetings.js';
import { festivalOn } from '../src/data/festivals.js';
import { floatOn } from '../src/data/traditions.js';
import { dateParts } from '../src/core/time.js';
import { areFriends } from '../src/data/friends.js';
import { scheduleFor } from '../src/data/schedules.js';
import { isOn, meetingsOn, talkFor, withMeetings, lineTime } from '../src/systems/meetings.js';
import { NPCRT, startTalk, meetingOf } from '../src/systems/npcs.js';
import { chats, clearTalk, tick } from '../src/systems/neighbourTalk.js';
import { runUpdaters } from '../src/core/registry.js';
import { freshFarm } from './setup.mjs';

const who = (id) => NPCRT.find((n) => n.id === id);
// a day of theirs in or after this week with no festival on it
const dayOf = (m, week = 1) => { let d = week * 7 + m.days[0] + 1; while (festivalOn(dateParts(d)) || floatOn(dateParts(d))) d += 7; return d; };
beforeEach(() => { freshFarm(); clearTalk(); G.cut = null; G.talking = null; });

// Puts the valley in the middle of a meeting, the neighbours having walked there from three hours before.
function goTo(m, { day = dayOf(m), weather = 'sun', far = false } = {}) {
  Object.assign(G.S, { day, weather, lastWeather: 'sun', time: m.from * 60 - 180, map: 'house', x: 11 * T, y: 7 * T });
  NPCRT.forEach((n) => { n.snap = true; n.hold = 0; });
  while (G.S.time < m.from * 60 + (m.to - m.from) * 30) { G.S.time += 0.25; runUpdaters(TICK / 40); }   // half way through, at the game's own pace
  const A = who(m.a);
  Object.assign(G.S, { map: m.map, x: A.x + (far ? 12 * T : 0), y: A.y + T });
}

test('every meeting is between two people with open ground to stand on, words that fit, and an aside each', () => {
  const seen = new Set(), family = [['hob', 'lio'], ['sabine', 'emmet'], ['ysolde', 'ferran']].map(String);
  for (const m of MEETINGS) {
    assert.ok(areFriends(m.a, m.b) || family.includes(`${m.a},${m.b}`), m.id);
    for (const [id, [x, y]] of Object.entries(m.at)) { assert.ok([m.a, m.b].includes(id)); assert.ok(!SOLID.has(MAPS[m.map].grid[y][x]), `${m.id}: ${id} stands in something`); }
    assert.ok(m.talks.length >= 3 && m.aside[m.a] && m.aside[m.b], m.id);
    for (const t of m.talks) {
      assert.ok(t.length >= 3 && new Set(t.map(([w]) => w)).size === 2, `${m.id}: both speak`);
      for (const [w, l] of t) { assert.ok([m.a, m.b].includes(w)); assert.ok(l.length <= LINE_MAX && !l.includes('\u2014'), l); }
    }
    for (const l of [...m.talks.map((t) => t.map(([, x]) => x).join('|')), ...Object.values(m.aside)]) { assert.ok(!seen.has(l), l); seen.add(l); }
  }
});

test('every pair of friends has a meeting of its own', async () => {
  const { FRIENDS } = await import('../src/data/friends.js');
  for (const f of FRIENDS) assert.ok(MEETINGS.some((m) => [f.a, f.b].every((id) => [m.a, m.b].includes(id))), `${f.a} and ${f.b}`);
});

test('nobody is due at two meetings at once', () => {
  for (const n of NPCS) for (let day = 1; day <= 7; day++) {
    const l = meetingsOn(n.id, day);
    for (const p of l) for (const q of l) assert.ok(p === q || p.to <= q.from || q.to <= p.from, `${n.id} day ${day}: ${p.id}, ${q.id}`);
  }
});

for (const week of [1, 5]) test(`they really turn up, on the clock, walking there (week ${week})`, () => {
  const late = [];
  for (const m of MEETINGS) { goTo(m, { day: dayOf(m, week), far: true }); if (meetingOf(who(m.a)) !== m) late.push(`${m.id}: ${[m.a, m.b].map((id) => { const n = who(id); return `${id} ${n.map} ${Math.floor(n.x / T)},${Math.floor(n.y / T)}`; }).join(' / ')}`); }
  assert.deepEqual(late, []);
});

test('no two people stand on the same tile at a meeting', () => {
  for (const m of MEETINGS) {
    goTo(m, { far: true });
    for (const id of [m.a, m.b]) { const n = who(id), on = NPCRT.filter((q) => q !== n && q.visible && !q.moving && q.map === n.map && Math.floor(q.x / T) === Math.floor(n.x / T) && Math.floor(q.y / T) === Math.floor(n.y / T)); assert.deepEqual(on.map((q) => q.id), [], `${m.id}: on ${id}`); }
  }
});

test('two meetings at the same time are out of earshot of each other', () => {
  for (const p of MEETINGS) for (const q of MEETINGS) {
    if (p === q || p.map !== q.map || !p.days.some((d) => q.days.includes(d)) || p.to <= q.from || q.to <= p.from) continue;
    for (const [ax, ay] of Object.values(p.at)) for (const [bx, by] of Object.values(q.at)) assert.ok(Math.max(Math.abs(ax - bx), Math.abs(ay - by)) > 2 * MEETING.near, `${p.id} and ${q.id}`);
    assert.ok(Object.keys(p.at).length && Object.keys(q.at).length, `${p.id} and ${q.id}: both at their own tables`);
  }
});

test('they wait for you to be near, then talk it through from the top, once that day', () => {
  const m = MEETINGS.find((x) => x.id === 'ines-nell');
  goTo(m, { far: true });
  for (let i = 0; i < 50; i++) tick(0.1);
  assert.equal(chats.size, 0, 'too far away to hear');
  G.S.x = who('nell').x; G.S.y = who('nell').y + 2 * T;
  const heard = [];
  for (let s = 0; s < 40; s += 0.1) { tick(0.1); const l = [...chats.values()][0]?.line; if (l && l !== heard.at(-1)) heard.push(l); }
  assert.deepEqual(heard, talkFor(m, G.S.day).map(([, l]) => l));
  assert.equal(chats.size, 0); assert.equal(who('nell').hold, 0, 'and are free to go');
});

test('talk to one of them and they pick it up again after', () => {
  const m = MEETINGS.find((x) => x.id === 'ines-nell');
  goTo(m); for (let i = 0; i < 20; i++) tick(0.1);
  const c = [...chats.values()][0], line = c.line, left = c.script.length;
  assert.ok(line);
  let said = []; on('ui:talk', (e) => said.push(e.text));
  startTalk(who('nell')); G.talking = 'nell'; startTalk(who('nell'));
  assert.ok(said.some((t) => t.includes(m.aside.nell)), 'she says what they are about');
  for (let i = 0; i < 200; i++) tick(0.1);
  assert.equal(c.script.length, left); assert.equal([...chats.values()][0], c);
  G.talking = null;
  for (let s = 0; s < lineTime(line) + 0.5; s += 0.1) tick(0.1);
  assert.equal(c.script.length, left - 1);
});

test('a different conversation each time, until they have had them all', () => {
  for (const m of MEETINGS) {
    const days = Array.from({ length: 70 }, (_, i) => i + 1).filter((d) => m.days.includes((d - 1) % 7)).slice(0, m.talks.length);
    assert.equal(new Set(days.map((d) => talkFor(m, d))).size, m.talks.length, m.id);
  }
});

test('nobody leaves work more than the usual half hour early to be there', () => {
  for (const m of MEETINGS) for (const id of Object.keys(m.at)) for (const day of m.days.map((d) => d + 8)) {
    const plain = scheduleFor(NPCS.find((n) => n.id === id), day), b = withMeetings(id, day, plain).find((x) => x.meet === m.id);
    for (const w of plain) if (w.map.startsWith('inside_') && w.to <= b.from) assert.ok(b.from - b.lead >= w.to - 30, `${m.id}: ${id} leaves ${w.map}`);
  }
});

test('called off when one cannot come, and by rain unless both are out in it anyway', () => {
  const ines = MEETINGS.find((x) => x.id === 'ines-nell'), eels = MEETINGS.find((x) => x.id === 'kit-ferran'), inn = MEETINGS.find((x) => x.id === 'rook-garrow');
  assert.ok(isOn(ines)); assert.ok(!isOn(ines, { away: (id) => id === 'nell' }));
  assert.ok(!isOn(ines, { wet: true })); assert.ok(isOn(eels, { wet: true })); assert.ok(isOn(inn, { wet: true }));
  const def = NPCS.find((n) => n.id === 'ines'), day = dayOf(ines), plain = scheduleFor(def, day);
  assert.ok(withMeetings('ines', day, plain).some((b) => b.meet === 'ines-nell'));
  assert.deepEqual(withMeetings('ines', day, plain, { away: (id) => id === 'nell' }), plain, 'her day goes on as it was');
  assert.ok(MEETING.near > 2);
});
